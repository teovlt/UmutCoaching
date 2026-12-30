// Texts API (D49), against a throwaway database: TEST_MONGODB_URI, never the
// real one. Its content is dropped.
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import express from "express";
import mongoose from "mongoose";
import { errorHandler, notFoundHandler } from "../src/middleware/error.middleware.js";
import { getPageTexts, PageText } from "../src/models/PageText.js";
import { User } from "../src/models/User.js";
import { settingsRouter } from "../src/routes/settings.routes.js";
import { textRouter } from "../src/routes/text.routes.js";
import { flatten } from "../src/utils/flatten.js";
import { signToken } from "../src/utils/jwt.js";
import { isTextPage, readPageTexts, textPages } from "../src/utils/pageTexts.js";
import { pageTexts } from "../../src/i18n/pages.js";

const empty = { fr: {}, en: {}, tr: {} };
const refused = (body: unknown) => assert.throws(() => readPageTexts(body), { status: 400 });

test("the API and the site know the same pages", () => {
  assert.deepEqual([...textPages].sort(), Object.keys(pageTexts).sort());
  assert.equal(isTextPage("accueil"), true);
  assert.equal(isTextPage("autre"), false);
});

test("texts are trimmed, empty ones left out", () => {
  assert.deepEqual(readPageTexts({ fr: { lead: " a\r\nb ", title: " ", items: ["x ", ""], none: [] } }), {
    ...empty,
    fr: { lead: "a\nb", items: ["x"] },
  });
});

test("the starting texts themselves are accepted", () => {
  for (const texts of Object.values(pageTexts)) assert.deepEqual(readPageTexts(texts), texts);
});

test("anything else is refused", () => {
  for (const body of [null, [], "x", { fr: [] }, { fr: "x" }, { fr: { a: 1 } }, { fr: { a: [1] } }, { fr: { a: { $gt: "" } } }])
    refused(body);
  for (const key of ["$set", "a.b", "__proto__", "Abc", "a".repeat(61)]) refused(JSON.parse(`{"fr":{"${key}":"x"}}`));
  refused({ fr: { a: "x".repeat(5001) } });
  refused({ fr: { a: Array(31).fill("x") } });
  refused({ fr: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`k${i}`, "x"])) });
});

test("flatten keeps lists, null and dates whole", () => {
  const date = new Date(0);
  assert.deepEqual(flatten({ a: { b: { c: 1 }, d: [{ e: 1 }] }, f: null, g: date }), { "a.b.c": 1, "a.d": [{ e: 1 }], f: null, g: date });
});

let server: Server;
let url = "";
const tokens: Record<string, string> = {};

const call = async (method: string, path: string, body?: unknown, role?: string) => {
  const res = await fetch(`${url}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(role ? { Authorization: `Bearer ${tokens[role]}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: res.status, json: (await res.json()) as any };
};

before(async () => {
  const uri = process.env.TEST_MONGODB_URI;
  if (!uri) throw new Error("Set TEST_MONGODB_URI to a throwaway MongoDB");
  process.env.JWT_SECRET ??= "test-only";
  // Own database name, so a real one can never be dropped by mistake
  await mongoose.connect(uri, { dbName: "umut-tests" });
  await mongoose.connection.dropDatabase();
  for (const role of ["admin", "dev"] as const) {
    const user = await User.create({ username: role, email: `${role}@example.test`, passwordHash: "not-a-real-hash", role });
    tokens[role] = signToken({ userId: user.id, version: 0 });
  }
  const app = express()
    .use(express.json())
    .use("/texts", textRouter)
    .use("/settings", settingsRouter)
    .use(notFoundHandler)
    .use(errorHandler);
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  server?.close();
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("nothing stored at first, and no writing without an account", async () => {
  assert.deepEqual(await call("GET", "/texts"), { status: 200, json: {} });
  assert.equal((await call("PUT", "/texts/accueil", { fr: { ctaTitle: "x" } })).status, 401);
  assert.deepEqual((await call("GET", "/texts")).json, {});
});

test("an admin and a dev can both change the texts, page by page", async () => {
  assert.equal((await call("PUT", "/texts/accueil", { fr: { ctaTitle: "Un" } }, "admin")).status, 200);
  assert.equal((await call("PUT", "/texts/methode", { tr: { goals: ["güç"] } }, "dev")).status, 200);
  assert.deepEqual((await call("GET", "/texts")).json, {
    accueil: { ...empty, fr: { ctaTitle: "Un" } },
    methode: { ...empty, tr: { goals: ["güç"] } },
  });
  // Saving again replaces the page: a text back to its start is forgotten
  await call("PUT", "/texts/accueil", {}, "dev");
  assert.deepEqual((await call("GET", "/texts")).json.accueil, empty);
});

test("unknown page and wrong content are refused", async () => {
  assert.equal((await call("PUT", "/texts/autre", {}, "admin")).status, 404);
  assert.equal((await call("PUT", "/texts/accueil", { fr: { a: 1 } }, "admin")).status, 400);
});

test("saving one settings screen keeps what the others saved", async () => {
  await call(
    "PUT",
    "/settings",
    { about: { title: "T", text: "Parcours" }, i18n: { en: { aboutText: "Story" }, tr: { aboutText: "Hikaye" } } },
    "admin",
  );
  const { json } = await call("PUT", "/settings", { phone: "1", i18n: { en: { hours: "Mon" } } }, "admin");
  assert.equal(json.about.text, "Parcours");
  assert.deepEqual([json.i18n.en.aboutText, json.i18n.en.hours, json.i18n.tr.aboutText], ["Story", "Mon", "Hikaye"]);
  // Emptying a field still works
  assert.equal((await call("PUT", "/settings", { about: { text: "" } }, "admin")).json.about.text, "");
});

test("a language missing from the database reads as unchanged", async () => {
  await PageText.collection.insertOne({ page: "vide", fr: null, en: null, tr: null });
  assert.deepEqual((await getPageTexts()).vide, empty);
  await PageText.collection.deleteOne({ page: "vide" });
});
