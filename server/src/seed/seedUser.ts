import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";
import { hashPassword } from "../utils/password.js";
import { createPrompt } from "../utils/prompt.js";
import { isRole, MIN_PASSWORD_LENGTH } from "../utils/roles.js";

// Interactive creation of an /admin account, so credentials never live in .env.
// When the email already exists, it sets a new password and role instead, and
// signs that account out everywhere: the way back in after a lost password.
// In production: `docker compose exec api node dist/seed/seedUser.js`
const run = async () => {
  const prompt = createPrompt();
  const email = (await prompt.ask("Email: ")).toLowerCase().trim();
  await connectDB();
  const existing = await User.findOne({ email }).select("+sessionVersion");
  const username = existing ? existing.username : (await prompt.ask("Username: ")).trim();
  const roleAnswer = (await prompt.ask(`Role, "admin" (the client) or "dev" (you) [${existing?.role ?? "admin"}]: `)).trim();
  const password = await prompt.ask(`Password (${MIN_PASSWORD_LENGTH} characters min): `);
  prompt.close();

  const role = roleAnswer || existing?.role || "admin";
  if (!email || !username || !password) throw new Error("Email, username and password are required");
  if (!isRole(role)) throw new Error('Role must be "admin" or "dev"');
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);

  if (existing) {
    existing.passwordHash = await hashPassword(password);
    existing.role = role;
    existing.sessionVersion = (existing.sessionVersion ?? 0) + 1;
    await existing.save();
    console.log(`User ${existing.username} updated (role ${role}, new password, signed out everywhere).`);
  } else if (await User.exists({ username })) {
    console.log("A user with this username already exists, skipping.");
  } else {
    await User.create({ username, email, role, passwordHash: await hashPassword(password) });
    console.log(`User ${username} created (role ${role}).`);
  }
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
