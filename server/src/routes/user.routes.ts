import bcrypt from "bcryptjs";
import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { requireAuth } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { hashPassword } from "../utils/password.js";
import { canManageRole, isRole, MIN_PASSWORD_LENGTH } from "../utils/roles.js";

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * /api/users: the /admin « Comptes » screen. Every account can list the accounts, add or remove `admin` accounts
 * and change its own password; only a `dev` can add or remove `dev` accounts (utils/roles.ts). Nobody can remove
 * their own account, so the site always keeps at least the one in use. There is no public sign-up.
 */
export const userRouter = Router();

userRouter.use(requireAuth);

userRouter.get("/", async (_req, res) => {
  res.json(await User.find().sort({ createdAt: 1 }));
});

userRouter.post("/", async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const username = text(body.username);
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const role = body.role ?? "admin";

  if (!username || !EMAIL.test(email)) throw new HttpError(400, "Nom d’utilisateur et e-mail valide obligatoires.");
  if (password.length < MIN_PASSWORD_LENGTH)
    throw new HttpError(400, `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
  if (!isRole(role)) throw new HttpError(400, "Rôle inconnu.");
  if (!canManageRole(req.user?.role, role)) throw new HttpError(403, "Seul un compte développeur peut créer ce type de compte.");
  if (await User.exists({ $or: [{ email }, { username }] }))
    throw new HttpError(409, "Un compte avec cet e-mail ou ce nom d’utilisateur existe déjà.");

  const user = await User.create({ username, email, role, passwordHash: await hashPassword(password) });
  res.status(201).json(user);
});

userRouter.delete("/:id", async (req, res) => {
  if (!isValidObjectId(req.params.id)) throw new HttpError(400, "Invalid id");
  if (req.params.id === req.user?.id) throw new HttpError(400, "Vous ne pouvez pas supprimer votre propre compte, c’est celui que vous utilisez.");
  const target = await User.findById(req.params.id);
  if (!target) throw new HttpError(404, "Not found");
  if (!canManageRole(req.user?.role, target.role))
    throw new HttpError(403, "Seul un compte développeur peut supprimer ce compte.");
  await target.deleteOne();
  res.status(204).send();
});

/** Changes the signed-in account's name and email. The current password is asked, as for a password change. */
userRouter.put("/me", async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const username = text(body.username);
  const email = text(body.email).toLowerCase();
  const current = typeof body.currentPassword === "string" ? body.currentPassword : "";
  if (!username || !EMAIL.test(email)) throw new HttpError(400, "Nom d’utilisateur et e-mail valide obligatoires.");

  const user = await User.findById(req.user?.id).select("+passwordHash");
  if (!user) throw new HttpError(404, "Not found");
  if (!(await bcrypt.compare(current, user.passwordHash))) throw new HttpError(400, "Ce n’est pas votre mot de passe actuel.");
  if (await User.exists({ _id: { $ne: user._id }, $or: [{ email }, { username }] }))
    throw new HttpError(409, "Un autre compte utilise déjà cet e-mail ou ce nom d’utilisateur.");

  user.username = username;
  user.email = email;
  await user.save();
  res.json(user);
});

/** Changes the signed-in account's password, signs it out everywhere else, and returns a fresh token for this tab. */
userRouter.put("/me/password", async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const current = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const next = typeof body.newPassword === "string" ? body.newPassword : "";
  if (next.length < MIN_PASSWORD_LENGTH)
    throw new HttpError(400, `Le nouveau mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);

  const user = await User.findById(req.user?.id).select("+passwordHash +sessionVersion");
  if (!user) throw new HttpError(404, "Not found");
  // 400, not 401: a 401 would send /admin back to the login page
  if (!(await bcrypt.compare(current, user.passwordHash))) throw new HttpError(400, "Ce n’est pas votre mot de passe actuel.");

  user.passwordHash = await hashPassword(next);
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await user.save();
  res.json({ token: signToken({ userId: user.id, version: user.sessionVersion }) });
});
