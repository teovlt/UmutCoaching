import { Router } from "express";
import { mailer } from "../email/mailer.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { BackupLog, backupModes, getBackupSettings } from "../models/Backup.js";
import type { BackupService } from "../backups/service.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** /api/backups: the developer's business, `dev` accounts only (the client never sees this screen). */
export const backupRouter = (backups: BackupService, schedule: { cron: string; timezone: string } | null) => {
  const router = Router();
  router.use(requireAuth, requireRole(["dev"]));

  /** Everything the « Sauvegardes » screen shows: state, settings and the last 50 attempts. */
  router.get("/", async (_req, res) => {
    const [settings, logs, files] = await Promise.all([
      getBackupSettings(),
      BackupLog.find().sort({ createdAt: -1 }).limit(50),
      backups.list(),
    ]);
    const kept = new Set(files.map((file) => file.name));
    res.json({
      enabled: backups.enabled,
      schedule,
      retention: backups.retention,
      mailerReady: mailer.delivers,
      settings: { mode: settings.mode, recipients: settings.recipients },
      history: logs.map((log) => ({ ...log.toJSON(), available: Boolean(log.name) && kept.has(log.name) })),
    });
  });

  router.put("/settings", async (req, res) => {
    const body = (req.body ?? {}) as { mode?: unknown; recipients?: unknown };
    if (!backupModes.includes(body.mode as never)) throw new HttpError(400, "Mode de sauvegarde inconnu (attendu : off, server ou email).");
    const recipients = (Array.isArray(body.recipients) ? body.recipients : [])
      .filter((email): email is string => typeof email === "string")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
    if (recipients.some((email) => !EMAIL.test(email))) throw new HttpError(400, "Une adresse e-mail n’est pas valide.");
    if (body.mode === "email" && recipients.length === 0)
      throw new HttpError(400, "Indiquez au moins une adresse pour l’envoi par e-mail.");

    const settings = await getBackupSettings();
    settings.mode = body.mode as (typeof backupModes)[number];
    settings.recipients = recipients;
    await settings.save();
    res.json({ mode: settings.mode, recipients: settings.recipients });
  });

  /** « Lancer une sauvegarde » (body {}) or « Télécharger une archive chiffrée » (body { download: true }). */
  router.post("/", async (req, res) => {
    if (!backups.enabled) throw new HttpError(409, "Backups are disabled: BACKUP_ENCRYPTION_KEY is unset");
    const download = (req.body as { download?: unknown } | undefined)?.download === true;
    res.status(201).json(await backups.run(download ? "download" : "manual", { by: req.user?.username ?? "" }));
  });

  router.get("/:name", async (req, res) => {
    const content = await backups.read(req.params.name);
    if (!content) throw new HttpError(404, "No such backup");
    res.attachment(req.params.name).type("application/octet-stream").send(content);
  });

  return router;
};
