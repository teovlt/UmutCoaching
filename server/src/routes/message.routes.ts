import { Router } from "express";
import rateLimit from "express-rate-limit";
import { isValidObjectId } from "mongoose";
import { requireAuth } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { emailConfig, mailer } from "../email/mailer.js";
import { contactEmail } from "../email/templates.js";
import { Message } from "../models/Message.js";
import { getSettings } from "../models/Settings.js";

// Contact form on /reserver: public, so rate limited and with a honeypot
const sendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Trop de messages envoyés. Réessayez plus tard ou écrivez directement par e-mail." },
});

const text = (value: unknown) => (typeof value === "string" ? value : "");

export const messageRouter = Router();

messageRouter.post("/", sendLimiter, async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  // Hidden "website" field: humans leave it empty, bots fill it in.
  // Answer as if it worked so they don't adapt.
  if (text(body.website)) {
    res.status(201).json({ ok: true });
    return;
  }
  const message = await Message.create({
    name: text(body.name),
    email: text(body.email),
    phone: text(body.phone),
    goal: text(body.goal),
    message: text(body.message),
  });
  res.status(201).json({ ok: true });
  // The message is saved and in /admin: the email is a notice, its failure only gets logged
  void notify(message).catch((error) => console.error("Contact message saved, but emailing it failed:", error));
});

/** Emails the request to CONTACT_EMAIL, or else to the email of /admin › Infos du site, Reply-To the visitor. */
const notify = async (message: { name: string; email: string; phone?: string | null; goal?: string | null; message: string }) => {
  const { contactEmail: configured, siteUrl } = emailConfig();
  const to = configured || (await getSettings()).email;
  if (!to) {
    console.warn("Contact message saved, but no CONTACT_EMAIL nor site email is set: no email was sent.");
    return;
  }
  const fields = { name: message.name, email: message.email, phone: message.phone ?? "", goal: message.goal ?? "", message: message.message };
  await mailer.send({ to, replyTo: message.email, ...contactEmail(fields, `${siteUrl}/admin/messages`) });
};

messageRouter.get("/", requireAuth, async (_req, res) => {
  res.json(await Message.find().sort({ createdAt: -1 }));
});

messageRouter.patch("/:id", requireAuth, async (req, res) => {
  if (!isValidObjectId(req.params.id)) throw new HttpError(400, "Invalid id");
  const read = (req.body as { read?: unknown } | undefined)?.read;
  if (typeof read !== "boolean") throw new HttpError(400, "read must be a boolean");
  const message = await Message.findByIdAndUpdate(req.params.id, { read }, { returnDocument: "after" });
  if (!message) throw new HttpError(404, "Not found");
  res.json(message);
});

messageRouter.delete("/:id", requireAuth, async (req, res) => {
  if (!isValidObjectId(req.params.id)) throw new HttpError(400, "Invalid id");
  const message = await Message.findByIdAndDelete(req.params.id);
  if (!message) throw new HttpError(404, "Not found");
  res.status(204).send();
});
