import express from "express";
import { backupConfig, createBackupService, scheduleBackups } from "./backups/service.js";
import { connectDB } from "./config/db.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import { authRouter } from "./routes/auth.routes.js";
import { backupRouter } from "./routes/backup.routes.js";
import { faqRouter, photoRouter, programmeRouter, temoignageRouter, videoRouter } from "./routes/content.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { messageRouter } from "./routes/message.routes.js";
import { settingsRouter } from "./routes/settings.routes.js";
import { textRouter } from "./routes/text.routes.js";
import { uploadRouter } from "./routes/upload.routes.js";
import { userRouter } from "./routes/user.routes.js";

// Read first: a malformed BACKUP_ENCRYPTION_KEY stops the boot instead of failing at 3 a.m.
const backupSettings = backupConfig();
const backups = createBackupService(backupSettings);
const backupSchedule =
  backups.enabled && backupSettings.cron !== "off" ? { cron: backupSettings.cron, timezone: backupSettings.timezone } : null;
if (process.env.NODE_ENV === "production" && !backups.enabled) {
  console.warn("BACKUP_ENCRYPTION_KEY is unset: no backup will be made");
}

const app = express();

// In production requests go through Traefik then nginx; trusting exactly those
// two hops gives the real client IP to the rate limiter without letting
// clients spoof it through X-Forwarded-For
app.set("trust proxy", process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : 0);
app.disable("x-powered-by");

// The admin and the site are served from the same origin as /api (nginx), so
// no CORS is needed
app.use(express.json({ limit: "1mb" }));

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/backups", backupRouter(backups, backupSchedule));
app.use("/api/programmes", programmeRouter);
app.use("/api/faqs", faqRouter);
app.use("/api/temoignages", temoignageRouter);
app.use("/api/videos", videoRouter);
app.use("/api/photos", photoRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/texts", textRouter);
app.use("/api/messages", messageRouter);
app.use("/api/uploads", uploadRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const port = process.env.PORT ? Number(process.env.PORT) : 4000;

connectDB()
  .then(() => {
    const server = app.listen(port, () => console.log(`API listening on port ${port}`));
    // A video upload (up to 300 MB, then compressed) can take longer than
    // Node's default 5 minutes
    server.requestTimeout = 15 * 60 * 1000;
    if (backupSchedule) {
      scheduleBackups(backups, backupSchedule.cron, backupSchedule.timezone);
      console.log(`Backups scheduled: "${backupSchedule.cron}" (${backupSchedule.timezone}), ${backups.retention} kept`);
    }
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB", err);
    process.exit(1);
  });
