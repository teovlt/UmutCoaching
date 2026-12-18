import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { User } from "../models/User.js";
import { emailConfig, mailer } from "../email/mailer.js";
import { RESET_LINK_MINUTES, resetPasswordEmail } from "../email/templates.js";
import { signToken } from "../utils/jwt.js";
import { hashPassword } from "../utils/password.js";
import { MIN_PASSWORD_LENGTH } from "../utils/roles.js";

// Stops password guessing; successful logins don't count against the limit
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many login attempts, please try again later" },
});

export const authRouter = Router();

authRouter.post("/login", loginLimiter, async (req, res) => {
  const { identifier, password } = (req.body ?? {}) as { identifier?: unknown; password?: unknown };
  if (typeof identifier !== "string" || typeof password !== "string" || !identifier || !password) {
    throw new HttpError(400, "Identifier and password are required");
  }

  const value = identifier.trim();
  const user = await User.findOne({ $or: [{ email: value.toLowerCase() }, { username: value }] }).select("+passwordHash +sessionVersion");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid credentials");
  }

  res.json({ token: signToken({ userId: user.id, version: user.sessionVersion ?? 0 }), user });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// « Mot de passe oublié » : at most 3 emails per visitor IP every 15 minutes
const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * Emails a one-hour, single-use link to /admin/nouveau-mot-de-passe. The answer is the same whether the email has an
 * account or not, so nobody can find out which addresses do.
 */
authRouter.post("/forgot-password", forgotLimiter, async (req, res) => {
  const email = (req.body as { email?: unknown } | undefined)?.email;
  if (typeof email !== "string" || !email.trim()) throw new HttpError(400, "Email is required");

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (user) {
    const token = randomBytes(32).toString("hex");
    user.resetTokenHash = sha256(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000);
    await user.save();
    const url = `${emailConfig().siteUrl}/admin/nouveau-mot-de-passe?token=${token}`;
    try {
      await mailer.send({ to: user.email, ...resetPasswordEmail(user.username, url) });
    } catch (error) {
      // Same answer anyway: an error here would tell that the account exists
      console.error("Password reset email failed:", error);
    }
  }
  res.json({ ok: true });
});

/** Sets the new password from the emailed link, then signs the account out everywhere. */
authRouter.post("/reset-password", loginLimiter, async (req, res) => {
  const { token, password } = (req.body ?? {}) as { token?: unknown; password?: unknown };
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) throw new HttpError(400, "Ce lien n’est pas valide.");
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH)
    throw new HttpError(400, `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);

  const user = await User.findOne({ resetTokenHash: sha256(token), resetTokenExpires: { $gt: new Date() } }).select(
    "+sessionVersion",
  );
  if (!user) throw new HttpError(400, "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.");

  user.passwordHash = await hashPassword(password);
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ ok: true });
});
