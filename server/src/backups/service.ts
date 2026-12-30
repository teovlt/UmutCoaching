import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Cron } from "croner";
import mongoose from "mongoose";
import { mailer } from "../email/mailer.js";
import { backupEmail } from "../email/templates.js";
import { BackupLog, getBackupSettings } from "../models/Backup.js";
import { errorMessage } from "../utils/errors.js";
import { createEncryptedBackup, isValidBackupKey } from "./archive.js";

export interface BackupFile {
  name: string;
  sizeBytes: number;
  createdAt: string;
}

export type BackupTrigger = "scheduled" | "manual" | "download";

/** Resend refuses more than 40 MB once base64-encoded: stay well under it. */
export const MAX_EMAILED_BYTES = 25 * 1024 * 1024;

/** "umut-2026-12-08T03-00-00Z.umbk": sorts by date, safe in any file system and URL. */
const FILE_PATTERN = /^umut-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z(-\d+)?\.umbk$/;

export const backupFileName = (date: Date) =>
  `umut-${date
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z")
    .replaceAll(":", "-")}.umbk`;

export const isBackupFileName = (name: string) => FILE_PATTERN.test(name);

const formatSize = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

/**
 * Settings, read from the environment (see .env.example):
 * - BACKUP_ENCRYPTION_KEY: 64 hex characters. Unset: backups are off (local development).
 * - BACKUP_DIR: where the files go (a Docker volume in production).
 * - BACKUP_CRON / BACKUP_TIMEZONE: when the automatic backup runs ("off" disables it).
 * - BACKUP_RETENTION: how many files are kept; the oldest are deleted after each new one.
 */
export const backupConfig = () => {
  const key = process.env.BACKUP_ENCRYPTION_KEY?.trim() || undefined;
  if (key && !isValidBackupKey(key)) throw new Error("BACKUP_ENCRYPTION_KEY must be 64 hexadecimal characters (openssl rand -hex 32)");
  const retention = Number(process.env.BACKUP_RETENTION || 14);
  return {
    key,
    dir: process.env.BACKUP_DIR?.trim() || "./backups",
    cron: process.env.BACKUP_CRON?.trim() || "0 3 * * *",
    timezone: process.env.BACKUP_TIMEZONE?.trim() || "Europe/Paris",
    retention: Number.isInteger(retention) && retention >= 1 ? retention : 14,
  };
};

type BackupConfig = ReturnType<typeof backupConfig>;

/** Encrypted backups of the whole database in BACKUP_DIR, each attempt logged. Restoring: src/scripts/restoreBackup.ts. */
export const createBackupService = ({ key, dir, retention }: BackupConfig) => {
  const list = async (): Promise<BackupFile[]> => {
    let names: string[];
    try {
      names = await readdir(dir);
    } catch {
      return [];
    }
    const files = await Promise.all(
      names.filter(isBackupFileName).map(async (name) => {
        const info = await stat(path.join(dir, name));
        return { name, sizeBytes: info.size, createdAt: info.mtime.toISOString() };
      }),
    );
    return files.sort((a, b) => b.name.localeCompare(a.name));
  };

  /** Keeps the backup just made (whatever its rank: several can share a second) and the most recent others. */
  const prune = async (made: string) => {
    const others = (await list()).filter((file) => file.name !== made);
    for (const file of others.slice(retention - 1)) await rm(path.join(dir, file.name));
  };

  /** The file's content, or null for an unknown or malformed name (never a path outside BACKUP_DIR). */
  const read = async (name: string) => {
    if (!isBackupFileName(name)) return null;
    try {
      return await readFile(path.join(dir, name));
    } catch {
      return null;
    }
  };

  /** Sends the file to the recipients of /admin › Sauvegardes. @returns The error, if the copy failed. */
  const emailCopy = async (name: string, encrypted: Buffer, documentCount: number, to: string[]) => {
    if (!mailer.delivers) return "Copie par e-mail non envoyée : RESEND_API_KEY n’est pas définie.";
    if (encrypted.length > MAX_EMAILED_BYTES)
      return `Trop lourde pour un e-mail (${formatSize(encrypted.length)}) : gardée sur le serveur.`;
    try {
      await mailer.send({
        to,
        ...backupEmail(name, documentCount, formatSize(encrypted.length)),
        attachments: [{ filename: name, content: encrypted }],
      });
      return "";
    } catch (error) {
      console.error(`Backup ${name} saved, but emailing it failed:`, error);
      return `Copie par e-mail échouée : ${errorMessage(error)}`;
    }
  };

  /**
   * Makes a backup now and logs it. `scheduled` follows the mode of /admin (nothing when it is off); `manual` also
   * emails it in email mode; `download` only keeps it, for the browser to fetch.
   * @returns The log entry, or null when the scheduled backup is turned off. @throws when backups are disabled.
   */
  const run = async (trigger: BackupTrigger, { by = "", now = new Date() } = {}) => {
    if (!key) throw new Error("Backups are disabled: BACKUP_ENCRYPTION_KEY is unset");
    const settings = await getBackupSettings();
    if (trigger === "scheduled" && settings.mode === "off") return null;

    try {
      const db = mongoose.connection.db;
      if (!db) throw new Error("Not connected to MongoDB");
      const { encrypted, documentCount } = await createEncryptedBackup(db, key);

      await mkdir(dir, { recursive: true });
      let name = backupFileName(now);
      // Two backups in the same second (a click right after the schedule): never overwrite one
      for (let i = 1; (await read(name)) !== null; i++) name = name.replace(/(-\d+)?\.umbk$/, `-${i}.umbk`);
      await writeFile(path.join(dir, name), encrypted, { mode: 0o600 });
      await prune(name);

      const recipients = settings.mode === "email" && trigger !== "download" ? settings.recipients : [];
      const error = recipients.length ? await emailCopy(name, encrypted, documentCount, recipients) : "";
      const emailedTo = recipients.length && !error ? recipients : [];

      console.log(
        `Backup ${name} (${trigger}): ${documentCount} documents, ${formatSize(encrypted.length)}${emailedTo.length ? ", emailed" : ""}`,
      );
      return await BackupLog.create({ ok: true, trigger, name, documentCount, sizeBytes: encrypted.length, emailedTo, by, error });
    } catch (error) {
      const message = errorMessage(error);
      // Logging a failure must not hide it: the caller still gets the error
      await BackupLog.create({ ok: false, trigger, by, error: message }).catch(() => {});
      throw error;
    }
  };

  return { enabled: Boolean(key), retention, list, read, run };
};

export type BackupService = ReturnType<typeof createBackupService>;

/** Runs the backup on BACKUP_CRON. Returns null when there is no schedule ("off") or backups are disabled. */
export const scheduleBackups = (service: BackupService, cron: string, timezone: string) => {
  if (!service.enabled || cron === "off") return null;
  return new Cron(cron, { timezone, protect: true, catch: (error) => console.error("Scheduled backup failed:", error) }, async () => {
    await service.run("scheduled");
  });
};
