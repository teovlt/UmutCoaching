// Sign-in, forgotten password, accounts and roles
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import jwt from "jsonwebtoken";
import { mailer } from "../src/email/mailer.js";
import { User } from "../src/models/User.js";
import { authRouter } from "../src/routes/auth.routes.js";
import { userRouter } from "../src/routes/user.routes.js";
import { signToken, verifyToken } from "../src/utils/jwt.js";
import { canManageRole, isDev, isRole } from "../src/utils/roles.js";
import { createAccount, PASSWORD, useApi, useDatabase } from "./helpers.js";

await useDatabase("accounts");
const call = await useApi(() => ({ "/auth": authRouter, "/users": userRouter }));
const login = (identifier: unknown, password: unknown, ip?: string) =>
  call("POST", "/auth/login", { body: { identifier, password }, ...(ip ? { ip } : {}) });

test("roles: a dev manages everyone, an admin only admins", () => {
  assert.equal(canManageRole("dev", "dev"), true);
  assert.equal(canManageRole("dev", "admin"), true);
  assert.equal(canManageRole("admin", "admin"), true);
  assert.equal(canManageRole("admin", "dev"), false);
  assert.equal(canManageRole("dev", "root"), false);
  assert.equal(isRole("root"), false);
  assert.equal(isDev(null), false);
});

test("tokens need a secret", () => {
  const secret = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  assert.throws(() => signToken({ userId: "1" }), /JWT_SECRET/);
  process.env.JWT_SECRET = secret;
  assert.equal(verifyToken(signToken({ userId: "1" })).userId, "1");
});

test("login by username or email, never showing the password hash", async () => {
  const { user } = await createAccount("admin", "umut");
  for (const identifier of ["umut", " UMUT@example.test "]) {
    const { status, json, text } = await login(identifier, PASSWORD);
    assert.equal(status, 200);
    assert.equal(verifyToken(json.token).userId, user.id);
    assert.equal(json.user.username, "umut");
    assert.doesNotMatch(text, /passwordHash|sessionVersion|resetToken/);
  }
});

test("wrong credentials and malformed logins are refused", async () => {
  assert.equal((await login("umut", "wrong")).status, 401);
  assert.equal((await login("nobody", PASSWORD)).status, 401);
  for (const [identifier, password] of [
    ["", "x"],
    ["umut", ""],
    [{ $gt: "" }, "x"],
    ["umut", { $gt: "" }],
  ]) {
    assert.equal((await login(identifier, password)).status, 400);
  }
  assert.equal((await call("POST", "/auth/login")).status, 400);
});

test("password guessing is blocked after 10 failures", async () => {
  const ip = "203.0.113.7";
  for (let i = 0; i < 10; i++) assert.equal((await login("umut", `wrong${i}`, ip)).status, 401);
  assert.equal((await login("umut", PASSWORD, ip)).status, 429);
});

test("a session opens only with a valid, current token", async () => {
  const { user, token } = await createAccount("admin");
  const me = (value?: string) => call("GET", "/auth/me", value === undefined ? {} : { token: value });
  assert.equal((await me(token)).json.user.id, user.id);
  assert.equal((await me()).status, 401);
  assert.equal((await me("nonsense")).status, 401);
  assert.equal((await me(jwt.sign({ userId: user.id }, "another secret"))).status, 401);
  // Before sessionVersion existed: no version in the token, none in the database
  await User.collection.updateOne({ _id: user._id }, { $set: { sessionVersion: null } });
  assert.equal((await me(signToken({ userId: user.id }))).status, 200);
  assert.equal(verifyToken((await login(user.username, PASSWORD)).json.token).version, 0);
  await User.updateOne({ _id: user._id }, { sessionVersion: 1 });
  assert.equal((await me(token)).json.message, "Session revoked");
  await user.deleteOne();
  assert.equal((await me(token)).json.message, "User no longer exists");
});

test("forgotten password: a single-use link that signs out everywhere", async (t) => {
  const sent: { to: unknown; text: string }[] = [];
  t.mock.method(mailer, "send", async (email: { to: unknown; text: string }) => void sent.push(email));
  const { user, token: session } = await createAccount("admin", "oubli");
  const forgot = (email?: unknown) => call("POST", "/auth/forgot-password", { body: { email } });
  const reset = (token: unknown, password: unknown) => call("POST", "/auth/reset-password", { body: { token, password } });

  // Same answer with or without an account
  assert.deepEqual((await forgot("personne@example.test")).json, { ok: true });
  assert.equal(sent.length, 0);
  assert.deepEqual((await forgot(" OUBLI@example.test ")).json, { ok: true });
  assert.equal(sent[0]?.to, user.email);
  const link = /token=([0-9a-f]{64})/.exec(sent[0]?.text ?? "")?.[1] as string;
  const stored = await User.findById(user.id).select("+resetTokenHash");
  assert.notEqual(stored?.resetTokenHash, link);

  assert.equal((await reset("abc", PASSWORD)).status, 400);
  assert.equal((await reset(undefined, PASSWORD)).status, 400);
  assert.equal((await reset(link, "court")).status, 400);
  assert.equal((await reset(link, undefined)).status, 400);
  assert.equal((await reset("0".repeat(64), "un nouveau mot de passe")).status, 400);
  assert.equal((await reset(link, "un nouveau mot de passe")).status, 200);
  assert.equal((await reset(link, "encore un mot de passe")).status, 400);
  assert.equal((await login("oubli", PASSWORD)).status, 401);
  assert.equal((await login("oubli", "un nouveau mot de passe")).status, 200);
  assert.equal((await call("GET", "/auth/me", { token: session })).status, 401);

  // Expired link, on an account from before sessionVersion
  await forgot("oubli@example.test");
  const second = /token=([0-9a-f]{64})/.exec(sent[1]?.text ?? "")?.[1];
  await User.collection.updateOne({ _id: user._id }, { $set: { resetTokenExpires: new Date(0), sessionVersion: null } });
  assert.equal((await reset(second, "un nouveau mot de passe")).status, 400);
  await User.updateOne({ _id: user._id }, { resetTokenExpires: new Date(Date.now() + 1000 * 60) });
  assert.equal((await reset(second, "un nouveau mot de passe")).status, 200);
});

test("forgotten password: bad requests, failing email, 3 per visitor", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(mailer, "send", async () => {
    throw new Error("Resend is down");
  });
  await createAccount("admin", "panne");
  const forgot = (body?: unknown) => call("POST", "/auth/forgot-password", { ip: "203.0.113.8", body });
  assert.equal((await forgot()).status, 400);
  assert.equal((await forgot({ email: " " })).status, 400);
  assert.deepEqual((await forgot({ email: "panne@example.test" })).json, { ok: true });
  assert.equal((await forgot({ email: "panne@example.test" })).status, 429);
  assert.equal((await call("POST", "/auth/reset-password")).status, 400);
});

test("accounts: list, create, and what is refused", async () => {
  const { token } = await createAccount("admin");
  const { token: dev } = await createAccount("dev");
  const good = { username: "sophie", email: "Sophie@Example.test", password: PASSWORD };
  const create = (body?: unknown, as = token) => call("POST", "/users", { token: as, body });

  assert.equal((await call("GET", "/users")).status, 401);
  const created = await create(good);
  assert.equal(created.status, 201);
  assert.deepEqual([created.json.email, created.json.role], ["sophie@example.test", "admin"]);
  const list = await call("GET", "/users", { token });
  assert.ok(list.json.some((user: { username: string }) => user.username === "sophie"));
  assert.doesNotMatch(list.text, /passwordHash/);

  assert.equal((await create(good)).status, 409);
  assert.equal((await create()).status, 400);
  assert.equal((await create({ ...good, username: 3 })).status, 400);
  assert.equal((await create({ ...good, email: "x" })).status, 400);
  assert.equal((await create({ ...good, password: "court" })).status, 400);
  assert.equal((await create({ ...good, role: "root" })).status, 400);
  assert.equal((await create({ ...good, username: "d", email: "d@d.fr", role: "dev" })).status, 403);
  assert.equal((await create({ ...good, username: "d", email: "d@d.fr", role: "dev" }, dev)).status, 201);
});

test("accounts: delete, never one's own nor a dev as an admin", async () => {
  const me = await createAccount("admin");
  const other = await createAccount("admin");
  const dev = await createAccount("dev");
  const remove = (id: string, token = me.token) => call("DELETE", `/users/${id}`, { token });
  assert.equal((await remove("x")).status, 400);
  assert.equal((await remove(me.id)).status, 400);
  assert.equal((await remove(dev.id)).status, 403);
  assert.equal((await remove(other.id)).status, 204);
  assert.equal((await remove(other.id)).status, 404);
  assert.equal((await remove(me.id, dev.token)).status, 204);
});

test("my account: name and email, with the current password", async () => {
  const { token, id } = await createAccount("admin", "avant");
  await createAccount("admin", "pris");
  const save = (body?: unknown) => call("PUT", "/users/me", { token, body });
  const good = { username: "apres", email: "Apres@Example.test", currentPassword: PASSWORD };
  assert.equal((await save()).status, 400);
  assert.equal((await save({ ...good, email: "x" })).status, 400);
  assert.equal((await save({ ...good, currentPassword: "wrong" })).status, 400);
  assert.equal((await save({ ...good, currentPassword: undefined })).status, 400);
  assert.equal((await save({ ...good, username: "pris" })).status, 409);
  assert.equal((await save(good)).json.email, "apres@example.test");
  assert.equal((await User.findById(id))?.username, "apres");
});

test("my password: the other devices are signed out, this one gets a new token", async () => {
  const { token, user } = await createAccount("admin");
  await User.collection.updateOne({ _id: user._id }, { $set: { sessionVersion: null } });
  const change = (body?: unknown) => call("PUT", "/users/me/password", { token, body });
  assert.equal((await change()).status, 400);
  assert.equal((await change({ currentPassword: PASSWORD, newPassword: "court" })).status, 400);
  assert.equal((await change({ newPassword: "un autre mot de passe" })).status, 400);
  const { status, json } = await change({ currentPassword: PASSWORD, newPassword: "un autre mot de passe" });
  assert.equal(status, 200);
  assert.equal((await call("GET", "/users", { token })).status, 401);
  assert.equal((await call("GET", "/users", { token: json.token })).status, 200);
});

test("an account deleted during its own request gets a 404", async () => {
  const { token } = await createAccount("admin");
  const find = User.findById.bind(User);
  for (const [path, body] of [
    ["/users/me", { username: "a", email: "a@a.fr", currentPassword: PASSWORD }],
    ["/users/me/password", { currentPassword: PASSWORD, newPassword: "un autre mot de passe" }],
  ] as const) {
    let reads = 0;
    // First read: the session check. Second: the route, once the account is gone
    const spy = mock.method(User, "findById", ((id: string) => (++reads === 1 ? find(id) : find("0".repeat(24)))) as never);
    assert.equal((await call("PUT", path, { token, body })).status, 404);
    spy.mock.restore();
  }
});
