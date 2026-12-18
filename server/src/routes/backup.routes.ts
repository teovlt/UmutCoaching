import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import type { BackupService } from "../backups/service.js";

/** /api/backups: the developer's business, `dev` accounts only (the client never sees this screen). */
export const backupRouter = (backups: BackupService, schedule: { cron: string; timezone: string } | null) => {
  const router = Router();
  router.use(requireAuth, requireRole(["dev"]));

  router.get("/", async (_req, res) => {
    res.json({
      enabled: backups.enabled,
      schedule,
      retention: backups.retention,
      emailsCopies: backups.emailsCopies,
      backups: await backups.list(),
    });
  });

  router.post("/", async (_req, res) => {
    if (!backups.enabled) throw new HttpError(409, "Backups are disabled: BACKUP_ENCRYPTION_KEY is unset");
    res.status(201).json(await backups.run("manual"));
  });

  router.get("/:name", async (req, res) => {
    const content = await backups.read(req.params.name);
    if (!content) throw new HttpError(404, "No such backup");
    res.attachment(req.params.name).type("application/octet-stream").send(content);
  });

  return router;
};
