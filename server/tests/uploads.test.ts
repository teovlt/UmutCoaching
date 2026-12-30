// Photos and videos sent from /admin. The video tests need ffmpeg, as the API does.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { createAccount, until, useApi, useDatabase } from "./helpers.js";

const dir = mkdtempSync(path.join(tmpdir(), "umut-uploads-"));
process.env.UPLOAD_DIR = path.join(dir, "uploads");
// Real ffmpeg, except when a test asks for a failure (first match of $BREAK in the arguments)
const wrapper = path.join(dir, "ffmpeg.sh");
writeFileSync(
  wrapper,
  `#!/bin/sh\nif [ -f "${dir}/break" ]; then case "$*" in *"$(cat "${dir}/break")"*) echo broken >&2; exit 1;; esac; fi\nexec ffmpeg "$@"\n`,
);
chmodSync(wrapper, 0o755);
process.env.FFMPEG_PATH = wrapper;
const { uploadRouter, uploadDir } = await import("../src/routes/upload.routes.js");

useDatabase("uploads");
const call = useApi(() => ({ "/uploads": uploadRouter }));
after(() => rmSync(dir, { recursive: true, force: true }));
let token = "";
before(async () => {
  token = (await createAccount("admin")).token;
});

const send = (to: string, content: Uint8Array | null, type = "", as: string | undefined = token) => {
  const form = new FormData();
  if (content) form.append("file", new Blob([content as BlobPart], { type }), "file");
  else form.append("other", "x");
  return call("POST", to, { form, ...(as ? { token: as } : {}) });
};
const breakOn = (words: string | null) => (words ? writeFileSync(`${dir}/break`, words) : rmSync(`${dir}/break`, { force: true }));
const served = (url: string) => path.join(uploadDir, path.basename(url));
const video = (name: string, args: string[]) => {
  const file = path.join(dir, name);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args, file]);
  return readFileSync(file);
};

test("a photo becomes a WebP of 2000 px at most, without its metadata", async () => {
  const photo = await sharp({ create: { width: 3000, height: 1500, channels: 3, background: "red" } })
    .withExif({ IFD0: { Copyright: "secret-place" } })
    .jpeg()
    .toBuffer();
  assert.ok(photo.includes("secret-place"));
  const { status, json } = await send("/uploads", photo, "image/jpeg");
  assert.deepEqual([status, json.width, json.height], [201, 2000, 1000]);
  assert.match(json.url, /^\/api\/uploads\/[0-9a-f]{24}\.webp$/);
  const file = readFileSync(served(json.url));
  assert.ok(!file.includes("secret-place"));
  const got = await call("GET", `/uploads/${path.basename(json.url)}`);
  assert.equal(got.status, 200);
  assert.match(got.headers.get("cache-control") ?? "", /immutable/);
});

test("photos: no account, no file, wrong type, unreadable", async () => {
  assert.equal((await send("/uploads", new Uint8Array([1]), "image/png", "")).status, 401);
  assert.equal((await send("/uploads", null)).status, 400);
  assert.equal((await send("/uploads", Buffer.from("<svg/>"), "image/svg+xml")).status, 400);
  assert.equal((await send("/uploads", Buffer.from("not an image"), "image/png")).status, 400);
  assert.equal((await send("/uploads", new Uint8Array(0), "image/png")).status, 400);
  assert.equal((await send("/uploads", new Uint8Array(16 * 1024 * 1024), "image/png")).json.message.slice(0, 18), "Fichier trop lourd");
  const form = new FormData();
  form.append("autre", new Blob(["x"], { type: "image/png" }), "x.png");
  assert.equal((await call("POST", "/uploads", { form, token })).json.message, "Unexpected file field");
});

test("a video becomes an MP4 with a poster; its sound is noticed", async () => {
  const loud = video("loud.mp4", [
    "-f",
    "lavfi",
    "-i",
    "testsrc=size=320x240:rate=10:duration=2",
    "-f",
    "lavfi",
    "-i",
    "sine=duration=2",
    "-pix_fmt",
    "yuv420p",
  ]);
  const { status, json } = await send("/uploads/video", loud, "video/mp4");
  assert.deepEqual([status, json.width, json.height, json.audio], [201, 320, 240, true]);
  assert.ok(existsSync(served(json.url)) && existsSync(served(json.poster)));

  // Shorter than a second: the poster is the first frame
  const short = video("short.mp4", ["-f", "lavfi", "-i", "testsrc=size=240x320:rate=10:duration=0.5", "-pix_fmt", "yuv420p"]);
  const silent = await send("/uploads/video", short, "video/quicktime");
  assert.deepEqual([silent.status, silent.json.audio, silent.json.height], [201, false, 320]);
  // The temporary frame goes just after the answer
  await until(() => readdirSync(path.join(uploadDir, ".tmp")).length === 0);
});

test("videos: refused or broken ones leave nothing behind", async (t) => {
  t.mock.method(console, "error", () => {});
  const before = readdirSync(uploadDir);
  assert.equal((await send("/uploads/video", new Uint8Array([1]), "video/mp4", "")).status, 401);
  assert.equal((await send("/uploads/video", null)).status, 400);
  assert.equal((await send("/uploads/video", new Uint8Array([1]), "image/png")).status, 400);
  assert.equal((await send("/uploads/video", Buffer.from("not a video"), "video/mp4")).status, 400);

  const good = readFileSync(path.join(dir, "short.mp4"));
  breakOn("-frames:v");
  assert.equal((await send("/uploads/video", good, "video/mp4")).status, 500);
  breakOn(null);
  assert.deepEqual(readdirSync(uploadDir), before);
  await until(() => readdirSync(path.join(uploadDir, ".tmp")).length === 0);
});

test("videos: ffmpeg missing, or gone midway", async (t) => {
  t.mock.method(console, "error", () => {});
  const good = readFileSync(path.join(dir, "short.mp4"));
  rmSync(wrapper);
  assert.equal((await send("/uploads/video", good, "video/mp4")).status, 400);
  // Removes itself once the poster is made: the sound check then finds no ffmpeg
  writeFileSync(wrapper, `#!/bin/sh\nffmpeg "$@"\ncode=$?\ncase "$*" in *-ss*) ;; *-frames:v*) rm "$0";; esac\nexit $code\n`);
  chmodSync(wrapper, 0o755);
  assert.equal((await send("/uploads/video", good, "video/mp4")).json.audio, false);
});

test("a video that never ends is stopped", async (t) => {
  t.mock.method(console, "error", () => {});
  writeFileSync(wrapper, "#!/bin/sh\nexec sleep 60\n");
  chmodSync(wrapper, 0o755);
  const real = globalThis.setTimeout;
  t.mock.method(globalThis, "setTimeout", ((fn: () => void, ms?: number, ...rest: unknown[]) =>
    real(fn, ms === 10 * 60 * 1000 ? 100 : ms, ...rest)) as never);
  assert.equal((await send("/uploads/video", readFileSync(path.join(dir, "short.mp4")), "video/mp4")).status, 400);
});
