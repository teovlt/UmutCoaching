import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, { type RequestHandler, Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { requireAuth } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { errorMessage } from "../utils/errors.js";

export const uploadDir = path.resolve(process.env.UPLOAD_DIR ?? "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// SVG is left out on purpose: it can carry scripts and is served from our origin
const accepted = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (accepted.has(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, "Formats acceptés : JPG, PNG, WebP, AVIF ou HEIC"));
  },
});

const MAX_SIDE = 2000;

// Phone photos arrive at several MB: turn every upload into a WebP at most
// 2000 px on its longest side, rotated upright and stripped of metadata
// (EXIF can hold the GPS position where the photo was taken).
const toWebp: RequestHandler = async (req, res, next) => {
  const file = req.file;
  if (!file) throw new HttpError(400, "Aucun fichier reçu");
  let image;
  try {
    image = sharp(file.buffer).rotate().resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true });
  } catch {
    throw new HttpError(400, "Image illisible");
  }
  const { data, info } = await image
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true })
    .catch(() => {
      throw new HttpError(400, "Image illisible");
    });
  const filename = `${crypto.randomBytes(12).toString("hex")}.webp`;
  await fs.promises.writeFile(path.join(uploadDir, filename), data);
  res.status(201).json({ url: `/api/uploads/${filename}`, width: info.width, height: info.height });
};

// -- Videos (/admin › Vidéos, D30) -----------------------------------------
// Phone videos weigh tens or hundreds of MB: each upload is written to disk,
// then ffmpeg turns it into an H.264 MP4 (sound kept as AAC, if any) at most
// 1280 px on its longest side and 90 s long (a few MB, starts playing before
// it is fully loaded), plus a WebP poster taken from it. The original is
// deleted. The site starts it muted, with a sound button when it has audio.
const ffmpegPath = process.env.FFMPEG_PATH || "ffmpeg";
const tmpDir = path.join(uploadDir, ".tmp");
fs.mkdirSync(tmpDir, { recursive: true });

const acceptedVideos = new Set(["video/mp4", "video/quicktime", "video/webm", "video/x-m4v", "video/3gpp", "video/x-matroska"]);
export const MAX_VIDEO_MB = 300;

const videoUpload = multer({
  storage: multer.diskStorage({
    destination: tmpDir,
    filename: (_req, _file, cb) => cb(null, crypto.randomBytes(12).toString("hex")),
  }),
  limits: { fileSize: MAX_VIDEO_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (acceptedVideos.has(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, "Formats acceptés : MP4, MOV (iPhone), WebM"));
  },
});

/** True when the file has an audio track: ffmpeg lists its streams on stderr
 *  (it exits with an error because no output is given, which is expected) */
const hasAudio = (file: string) =>
  new Promise<boolean>((resolve) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-i", file], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 20_000) stderr += chunk.toString();
    });
    child.on("error", () => resolve(false));
    child.on("close", () => resolve(/Stream #\d+:\d+.*: Audio:/.test(stderr)));
  });

/** Runs ffmpeg with the given arguments (never through a shell); rejects on failure */
const ffmpeg = (args: string[], timeoutMs = 10 * 60 * 1000) =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = (stderr + chunk.toString()).slice(-2000);
    });
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with ${code}: ${stderr.trim()}`));
    });
  });

// Longest side at most 1280 px, even dimensions (required by H.264)
const scale = "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'";

const toMp4: RequestHandler = async (req, res) => {
  const file = req.file;
  if (!file) throw new HttpError(400, "Aucun fichier reçu");
  const name = crypto.randomBytes(12).toString("hex");
  const video = path.join(uploadDir, `${name}.mp4`);
  const frame = path.join(tmpDir, `${name}.jpg`);
  try {
    await ffmpeg([
      // Only read the uploaded file: no network or playlist tricks
      "-protocol_whitelist",
      "file",
      "-i",
      file.path,
      "-t",
      "90",
      // First video track, and the first audio track if there is one
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-c:a",
      "aac",
      "-b:a",
      "96k",
      "-ac",
      "2",
      "-map_metadata",
      "-1",
      "-vf",
      scale,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "28",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      video,
    ]);
  } catch (err) {
    console.error("[upload] video", errorMessage(err));
    await fs.promises.rm(video, { force: true });
    throw new HttpError(400, "Vidéo illisible ou format non pris en charge");
  } finally {
    await fs.promises.rm(file.path, { force: true });
  }
  try {
    // A frame one second in (the very first one is often black), else the first
    await ffmpeg(["-ss", "1", "-i", video, "-frames:v", "1", frame]).catch(() => undefined);
    if (!fs.existsSync(frame)) await ffmpeg(["-i", video, "-frames:v", "1", frame]);
    const { data, info } = await sharp(frame).webp({ quality: 75 }).toBuffer({ resolveWithObject: true });
    await fs.promises.writeFile(path.join(uploadDir, `${name}.webp`), data);
    res.status(201).json({
      url: `/api/uploads/${name}.mp4`,
      poster: `/api/uploads/${name}.webp`,
      width: info.width,
      height: info.height,
      audio: await hasAudio(video),
    });
  } catch (err) {
    console.error("[upload] poster", errorMessage(err));
    await fs.promises.rm(video, { force: true });
    throw new HttpError(500, "La vidéo n'a pas pu être préparée");
  } finally {
    await fs.promises.rm(frame, { force: true });
  }
};

export const uploadRouter = Router();

uploadRouter.post("/", requireAuth, upload.single("file"), toWebp);
uploadRouter.post("/video", requireAuth, videoUpload.single("file"), toMp4);

// Filenames are random and never reused, so they can be cached forever
// (dotfiles are ignored by default: .tmp is never served)
uploadRouter.use(express.static(uploadDir, { immutable: true, maxAge: "1y", index: false }));
