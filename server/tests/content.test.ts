// Content collections, contact messages, settings, health and errors
import assert from "node:assert/strict";
import { test } from "node:test";
import { Router } from "express";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { mailer } from "../src/email/mailer.js";
import { requireRole } from "../src/middleware/auth.middleware.js";
import { HttpError } from "../src/middleware/error.middleware.js";
import { Message } from "../src/models/Message.js";
import { Settings } from "../src/models/Settings.js";
import { faqRouter, photoRouter, programmeRouter, temoignageRouter, videoRouter } from "../src/routes/content.routes.js";
import { healthRouter } from "../src/routes/health.routes.js";
import { messageRouter } from "../src/routes/message.routes.js";
import { settingsRouter } from "../src/routes/settings.routes.js";
import { errorMessage } from "../src/utils/errors.js";
import { createAccount, until, useApi, useDatabase } from "./helpers.js";

await useDatabase("content");
const call = await useApi(() => ({
  "/faqs": faqRouter,
  "/photos": photoRouter,
  "/programmes": programmeRouter,
  "/temoignages": temoignageRouter,
  "/videos": videoRouter,
  "/messages": messageRouter,
  "/settings": settingsRouter,
  "/health": healthRouter,
  "/broken": Router()
    .get("/bug", () => {
      throw new Error("a bug");
    })
    .get("/teapot", () => {
      throw new HttpError(418, "Teapot");
    })
    .get("/role", requireRole(["dev"])),
}));
let token = "";
token = (await createAccount("admin")).token;

test("a collection: hidden items stay private, order is kept", async () => {
  const add = (body: unknown) => call("POST", "/faqs", { token, body });
  const one = (await add({ question: " Un ? ", answer: "Oui", createdAt: "2000-01-01", _id: "x" })).json;
  const two = (await add({ question: "Deux ?", answer: "Non", visible: false })).json;
  const nine = (await add({ question: "Neuf ?", answer: "Si", order: 9 })).json;
  assert.deepEqual([one.question, one.order, two.order, nine.order], ["Un ?", 0, 1, 9]);
  assert.ok(!("_id" in one) && !("__v" in one));
  assert.notEqual(one.createdAt.slice(0, 4), "2000");

  const questions = async (path: string, as?: string) =>
    (await call("GET", path, as ? { token: as } : {})).json.map((f: any) => f.question);
  assert.deepEqual(await questions("/faqs"), ["Un ?", "Neuf ?"]);
  assert.deepEqual(await questions("/faqs/admin", token), ["Un ?", "Deux ?", "Neuf ?"]);
  const reordered = await call("PUT", "/faqs/reorder", { token, body: { ids: [nine.id, one.id, two.id] } });
  assert.deepEqual(
    reordered.json.map((f: any) => f.id),
    [nine.id, one.id, two.id],
  );

  assert.equal((await call("PUT", `/faqs/${two.id}`, { token, body: { visible: true } })).json.answer, "Non");
  assert.equal((await call("DELETE", `/faqs/${two.id}`, { token })).status, 204);
  assert.equal((await call("DELETE", `/faqs/${two.id}`, { token })).status, 404);
  assert.equal((await call("PUT", `/faqs/${two.id}`, { token, body: {} })).status, 404);
});

test("a collection: nothing is written without an account", async () => {
  const id = "0".repeat(24);
  for (const path of ["/faqs", "/photos", "/programmes", "/temoignages", "/videos"]) {
    assert.equal((await call("GET", `${path}/admin`)).status, 401);
    assert.equal((await call("POST", path, { body: {} })).status, 401);
    assert.equal((await call("PUT", `${path}/reorder`, { body: { ids: [] } })).status, 401);
    assert.equal((await call("PUT", `${path}/${id}`, { body: {} })).status, 401);
    assert.equal((await call("DELETE", `${path}/${id}`)).status, 401);
  }
});

test("a collection: malformed requests are refused", async () => {
  assert.equal((await call("POST", "/faqs", { token })).status, 400);
  assert.equal((await call("POST", "/faqs", { token, body: [] })).status, 400);
  assert.equal((await call("POST", "/faqs", { token, body: { question: "sans réponse" } })).status, 400);
  assert.equal((await call("POST", "/faqs", { token, raw: "{oops" })).json.message, "Invalid JSON");
  assert.equal((await call("PUT", "/faqs/x", { token, body: {} })).status, 400);
  assert.equal((await call("PUT", "/faqs/reorder", { token })).status, 400);
  for (const ids of ["x", ["x"], [3]]) assert.equal((await call("PUT", "/faqs/reorder", { token, body: { ids } })).status, 400);
});

test("a programme is served by its address, once and only if visible", async () => {
  const body = { title: "Coaching", slug: "coaching", format: "salle" };
  const { json } = await call("POST", "/programmes", { token, body });
  assert.equal((await call("GET", "/programmes/slug/coaching")).json.title, "Coaching");
  assert.equal((await call("POST", "/programmes", { token, body })).status, 409);
  assert.equal((await call("POST", "/programmes", { token, body: { ...body, slug: "Pas Bon" } })).status, 400);
  await call("PUT", `/programmes/${json.id}`, { token, body: { visible: false } });
  assert.equal((await call("GET", "/programmes/slug/coaching")).status, 404);
});

test("a review needs the client's written consent", async () => {
  const review = { name: "Test", quote: "Exemple", consentDate: "2026-01-01" };
  assert.equal((await call("POST", "/temoignages", { token, body: review })).status, 400);
  assert.equal((await call("POST", "/temoignages", { token, body: { ...review, consent: false } })).status, 400);
  assert.equal((await call("POST", "/temoignages", { token, body: { name: "Test", quote: "Exemple", consent: true } })).status, 400);
  const { json } = await call("POST", "/temoignages", { token, body: { ...review, consent: true } });
  assert.equal((await call("PUT", `/temoignages/${json.id}`, { token, body: { consent: false } })).status, 400);
  assert.equal((await call("PUT", `/temoignages/${json.id}`, { token, body: { rating: 6 } })).status, 400);
});

test("before / after photos need both of them, and their own consent", async () => {
  const [before, after] = [{ url: "/api/uploads/b.webp" }, { url: "/api/uploads/a.webp" }];
  const review = { name: "Test", quote: "Exemple", consent: true, consentDate: "2026-01-01" };
  const pair = { ...review, photoMode: "avant-apres", before, after };
  const add = (body: object) => call("POST", "/temoignages", { token, body });
  assert.match((await add({ ...pair, after: { url: "" }, photoConsent: true })).json.message, /les deux photos/);
  assert.match((await add({ ...pair, before: undefined, photoConsent: true })).json.message, /les deux photos/);
  const refused = await add(pair);
  assert.equal(refused.status, 400);
  assert.match(refused.json.message, /accord écrit du client pour ses photos/);
  const { json, status } = await add({ ...pair, photoConsent: true });
  assert.equal(status, 201);

  // Framing (D60): a default one, then the one chosen, within limits
  assert.deepEqual(json.before, { ...before, alt: "", zoom: 1, x: 50, y: 25 });
  const framed = await call("PUT", `/temoignages/${json.id}`, { token, body: { before: { ...before, zoom: 2, x: 90, y: 61 } } });
  assert.deepEqual(framed.json.before, { ...before, alt: "", zoom: 2, x: 90, y: 61 });
  assert.equal((await call("PUT", `/temoignages/${json.id}`, { token, body: { before: { ...before, zoom: 4 } } })).status, 400);

  // A partial change is checked with what was saved
  const change = async (body: object) => (await call("PUT", `/temoignages/${json.id}`, { token, body })).status;
  assert.equal(await change({ visible: false }), 200);
  assert.equal(await change({ photoConsent: false }), 400);
  assert.equal(await change({ after: { url: "" } }), 400);
  assert.equal(await change({ photoMode: "photo", photoConsent: false }), 200);
  assert.equal(await change({ photoMode: "avant-apres" }), 400);
});

test("messages are kept 3 years, as said on /confidentialite", () => {
  const [, options] = Message.schema.indexes().find(([fields]) => "createdAt" in fields) ?? [];
  assert.equal(options?.expireAfterSeconds, 3 * 365 * 24 * 3600);
});

test("one review at a time at the top of the home page", async () => {
  const add = async (name: string) =>
    (await call("POST", "/temoignages", { token, body: { name, quote: "x", consent: true, consentDate: "2026-01-01", hero: true } })).json
      .id;
  const heroes = async () => (await call("GET", "/temoignages")).json.filter((r: any) => r.hero).map((r: any) => r.name);
  const first = await add("A");
  await add("B");
  assert.deepEqual(await heroes(), ["B"]);
  await call("PUT", `/temoignages/${first}`, { token, body: { hero: true } });
  assert.deepEqual(await heroes(), ["A"]);
});

test("contact form: saved, emailed with the visitor's words escaped", async (t) => {
  const sent: any[] = [];
  t.mock.method(mailer, "send", async (email: unknown) => void sent.push(email));
  const warned = t.mock.method(console, "warn", () => {});
  const failed = t.mock.method(console, "error", () => {});
  const send = (body?: unknown) => call("POST", "/messages", { body });
  const good = { name: "Léa <b>", email: "Lea@Example.test", goal: "Force", phone: "06", message: "Bonjour <script>" };

  // No address anywhere: saved all the same
  assert.equal((await send(good)).status, 201);
  await until(() => warned.mock.callCount() === 1);
  await Settings.updateOne({ key: "site" }, { email: "site@example.test" });
  await send({ name: "Léa", email: "lea@example.test" });
  await until(() => sent.length === 1);
  assert.deepEqual([sent[0].to, sent[0].replyTo], ["site@example.test", "lea@example.test"]);
  process.env.CONTACT_EMAIL = "contact@example.test";
  await send(good);
  await until(() => sent.length === 2);
  delete process.env.CONTACT_EMAIL;
  assert.equal(sent[1].to, "contact@example.test");
  assert.match(sent[1].html, /&lt;script&gt;/);
  assert.doesNotMatch(sent[1].html, /<script>|<b>/);

  // Phone and goal emptied in the database read as empty
  const create = Message.create.bind(Message);
  const spy = t.mock.method(Message, "create", (async (doc: object) =>
    Object.assign(await create(doc as never), { phone: null, goal: null })) as never);
  await send(good);
  await until(() => sent.length === 3);
  spy.mock.restore();
  assert.doesNotMatch(sent[2].text, /Téléphone|Objectif/);

  t.mock.method(mailer, "send", async () => {
    throw new Error("down");
  });
  assert.equal((await send(good)).status, 201);
  await until(() => failed.mock.callCount() === 1);
  assert.equal(await Message.countDocuments(), 5);

  assert.equal((await send()).status, 400);
  assert.equal((await send({ ...good, email: "x" })).status, 400);
  assert.equal((await send({ ...good, name: { $gt: "" } })).status, 400);
  // A bot fills the hidden field: told yes, nothing saved
  assert.equal((await send({ ...good, website: "spam" })).status, 201);
  assert.equal(await Message.countDocuments(), 5);
});

test("contact form: 5 messages an hour per visitor", async () => {
  const send = () => call("POST", "/messages", { ip: "203.0.113.9", body: { website: "x" } });
  for (let i = 0; i < 5; i++) assert.equal((await send()).status, 201);
  assert.equal((await send()).status, 429);
});

test("messages: read, marked and deleted by an account only", async () => {
  assert.equal((await call("GET", "/messages")).status, 401);
  const [message] = (await call("GET", "/messages", { token })).json;
  const path = `/messages/${message.id}`;
  const patch = (to: string, body?: unknown) => call("PATCH", to, { token, body });
  assert.equal((await call("PATCH", path, { body: { read: true } })).status, 401);
  assert.equal((await call("DELETE", path)).status, 401);
  assert.equal((await patch(path, { read: true })).json.read, true);
  assert.equal((await patch(path, { read: "yes" })).status, 400);
  assert.equal((await patch(path)).status, 400);
  assert.equal((await patch("/messages/x", { read: true })).status, 400);
  assert.equal((await call("DELETE", "/messages/x", { token })).status, 400);
  assert.equal((await call("DELETE", path, { token })).status, 204);
  assert.equal((await call("DELETE", path, { token })).status, 404);
  assert.equal((await patch(path, { read: true })).status, 404);
});

test("settings: read by everyone, written by an account", async () => {
  await Settings.deleteMany({});
  assert.equal((await call("GET", "/settings")).json.key, "site");
  assert.equal((await call("PUT", "/settings", { body: { city: "x" } })).status, 401);
  assert.equal((await call("PUT", "/settings", { token })).status, 400);
  assert.equal((await call("PUT", "/settings", { token, body: [] })).status, 400);
  const { json } = await call("PUT", "/settings", { token, body: { key: "other", id: "x", city: " Genève " } });
  assert.deepEqual([json.key, json.city], ["site", "Genève"]);
  assert.equal(await Settings.countDocuments(), 1);
});

test("errors: known ones say what is wrong, bugs say nothing", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  assert.equal((await call("GET", "/nowhere")).status, 404);
  assert.deepEqual((await call("GET", "/broken/teapot")).json, { message: "Teapot" });
  const bug = await call("GET", "/broken/bug");
  assert.deepEqual([bug.status, bug.json.message], [500, "Internal server error"]);
  assert.equal(logged.mock.callCount(), 1);
  // requireRole without requireAuth before it: refused
  assert.equal((await call("GET", "/broken/role")).status, 403);
  assert.equal(errorMessage(new Error("a")), "a");
  assert.equal(errorMessage("b"), "b");
});

test("health follows the database, which needs an address", async () => {
  assert.deepEqual((await call("GET", "/health")).json, { status: "ok", db: "up" });
  const { host, port, name } = mongoose.connection;
  await mongoose.disconnect();
  assert.equal((await call("GET", "/health")).status, 503);
  delete process.env.MONGODB_URI;
  await assert.rejects(connectDB(), /MONGODB_URI/);
  process.env.MONGODB_URI = `mongodb://${host}:${port}/${name}`;
  await connectDB();
  assert.equal((await call("GET", "/health")).status, 200);
});
