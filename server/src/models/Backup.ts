import { type InferSchemaType, Schema, model } from "mongoose";
import { toJSON } from "./shared.js";

/**
 * How the nightly backup is delivered, chosen in /admin › Sauvegardes (D46):
 * - `off`: no nightly backup (« Sauvegarder maintenant » still works);
 * - `server`: kept in BACKUP_DIR only;
 * - `email`: kept in BACKUP_DIR and sent as an encrypted attachment to `recipients`.
 * The key and the schedule stay in the environment: they are secrets / server settings.
 */
export const backupModes = ["off", "server", "email"] as const;
export type BackupMode = (typeof backupModes)[number];

const backupSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "backups" },
    mode: { type: String, enum: backupModes, required: true },
    recipients: { type: [String], default: [] },
  },
  { timestamps: true, toJSON },
);

export const BackupSettings = model("BackupSettings", backupSettingsSchema);

/** The settings, created on first read from BACKUP_EMAIL (email if set, else server only). */
export const getBackupSettings = async () => {
  const existing = await BackupSettings.findOne({ key: "backups" });
  if (existing) return existing;
  const fromEnv = (process.env.BACKUP_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return BackupSettings.create({ key: "backups", mode: fromEnv.length ? "email" : "server", recipients: fromEnv });
};

export const backupTriggers = ["scheduled", "manual", "download"] as const;

/** One line of the « Historique »: every backup attempt, failed ones included. */
const backupLogSchema = new Schema(
  {
    ok: { type: Boolean, required: true },
    trigger: { type: String, enum: backupTriggers, required: true },
    /** File name in BACKUP_DIR (none when it failed) */
    name: { type: String, default: "" },
    documentCount: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    /** Addresses it was emailed to (empty: not emailed) */
    emailedTo: { type: [String], default: [] },
    /** Username of who clicked, for manual backups */
    by: { type: String, default: "" },
    /** What went wrong (failed backup or failed email copy) */
    error: { type: String, default: "" },
  },
  { timestamps: true, toJSON },
);

export type BackupLogDocument = InferSchemaType<typeof backupLogSchema>;

export const BackupLog = model("BackupLog", backupLogSchema);
