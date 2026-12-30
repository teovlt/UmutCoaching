// What runs in its own process: the API itself, the seeds and the restore
// script, each started as in production, on a throwaway database.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { createEncryptedBackup } from "../src/backups/archive.js";
import { Faq } from "../src/models/Faq.js";
import { Programme } from "../src/models/Programme.js";
import { Settings } from "../src/models/Settings.js";
import { User } from "../src/models/User.js";
import { testUri, until, useDatabase } from "./helpers.js";

const KEY = "ab".repeat(32);
const hooks = new URL("../../tests/hooks.mjs", import.meta.url).href;
// Lets a stopped process end normally, so that its coverage is written
const onStop = "data:text/javascript,process.on('SIGTERM',()=>process.exit(0))";
const dir = await mkdtemp(path.join(tmpdir(), "umut-scripts-"));
// Not where the backups are, to check that they are found in BACKUP_DIR
const elsewhere = path.join(dir, "elsewhere");
await mkdir(elsewhere);
await useDatabase("scripts");
after(() => rm(dir, { recursive: true, force: true }));

const start = (script: string, args: string[] = [], env: Record<string, string> = {}) => {
  // Nothing from the developer's environment, except what Node and the coverage need
  const { PATH, HOME, NODE_V8_COVERAGE } = process.env;
  const child = spawn(
    process.execPath,
    ["--import", hooks, "--import", onStop, path.resolve(import.meta.dirname, "../src", script), ...args],
    {
      cwd: elsewhere,
      env: {
        PATH,
        HOME,
        ...(NODE_V8_COVERAGE ? { NODE_V8_COVERAGE } : {}),
        MONGODB_URI: testUri("scripts"),
        JWT_SECRET: "test-only",
        ...env,
      },
    },
  );
  const state = { child, out: "" };
  child.stdout.on("data", (chunk) => (state.out += chunk));
  child.stderr.on("data", (chunk) => (state.out += chunk));
  return { ...state, output: () => state.out, done: new Promise<number | null>((resolve) => child.on("close", resolve)) };
};
const run = async (
  script: string,
  { args = [], env = {}, input = "" }: { args?: string[]; env?: Record<string, string>; input?: string } = {},
) => {
  const started = start(script, args, env);
  started.child.stdin.end(input);
  const code = await started.done;
  return { code, out: started.output() };
};
const freePort = () =>
  new Promise<string>((resolve) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(String(port)));
    });
  });

test("the API starts, answers and schedules its backups", async () => {
  const PORT = await freePort();
  const api = start("index.ts", [], { PORT, TRUST_PROXY: "2", BACKUP_ENCRYPTION_KEY: KEY });
  await until(() => api.output().includes("Backups scheduled"));
  assert.match(api.output(), /Backups scheduled: "0 3 \* \* \*" \(Europe\/Paris\), 14 kept/);
  const health = await fetch(`http://127.0.0.1:${PORT}/api/health`);
  assert.deepEqual([health.status, health.headers.get("x-powered-by")], [200, null]);
  for (const route of ["programmes", "faqs", "temoignages", "videos", "photos", "settings", "texts"]) {
    assert.equal((await fetch(`http://127.0.0.1:${PORT}/api/${route}`)).status, 200, route);
  }
  for (const route of ["users", "messages", "auth/me", "backups"]) {
    assert.equal((await fetch(`http://127.0.0.1:${PORT}/api/${route}`)).status, 401, route);
  }
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/api/nowhere`)).status, 404);
  api.child.kill();
  await api.done;
});

test("in production, missing backups are announced; no schedule when it is off", async () => {
  const PORT = await freePort();
  const without = start("index.ts", [], { PORT, NODE_ENV: "production" });
  await until(() => without.output().includes("API listening"));
  assert.match(without.output(), /no backup will be made/);
  without.child.kill();
  await without.done;
  const off = start("index.ts", [], { PORT, BACKUP_ENCRYPTION_KEY: KEY, BACKUP_CRON: "off" });
  await until(() => off.output().includes("API listening"));
  assert.doesNotMatch(off.output(), /scheduled/);
  off.child.kill();
  await off.done;
});

test("the API does not start without a database, nor with a bad backup key", async () => {
  // No PORT: the default one is read, but never listened on
  const noDatabase = await run("index.ts", { env: { MONGODB_URI: "" } });
  assert.equal(noDatabase.code, 1);
  assert.match(noDatabase.out, /Failed to connect to MongoDB/);
  assert.equal((await run("index.ts", { env: { BACKUP_ENCRYPTION_KEY: "short" } })).code, 1);
});

test("seedUser: creates an account, then changes its role or password", async () => {
  const seed = (...answers: string[]) => run("seed/seedUser.ts", { input: answers.map((a) => `${a}\n`).join("") });
  const find = () => User.findOne({ email: "teo@example.test" }).select("+passwordHash +sessionVersion");
  assert.match((await seed("Teo@example.test ", "teo", "dev", "correct horse battery")).out, /User teo created \(role dev\)/);
  const made = await find();
  assert.equal(made?.role, "dev");
  assert.ok(await bcrypt.compare("correct horse battery", made?.passwordHash ?? ""));

  assert.match((await seed("teo@example.test", "", "")).out, /updated \(role dev\)/);
  assert.equal((await find())?.passwordHash, made?.passwordHash);
  await User.collection.updateOne({ email: "teo@example.test" }, { $set: { sessionVersion: null } });
  assert.match((await seed("teo@example.test", "admin", "another long password")).out, /role admin, new password/);
  assert.deepEqual([(await find())?.role, (await find())?.sessionVersion], ["admin", 1]);
  await User.collection.updateOne({ email: "teo@example.test" }, { $set: { role: "" } });
  assert.match((await seed("teo@example.test", "", "")).out, /updated \(role admin\)/);

  assert.match((await seed("other@example.test", "teo", "", "correct horse battery")).out, /already exists, skipping/);
  for (const [answers, message] of [
    [["other@example.test", "other", "", ""], /are required/],
    [["other@example.test", "other", "root", "correct horse battery"], /Role must be/],
    [["other@example.test", "other", "", "short"], /at least 12/],
    [[], /are required/],
  ] as const) {
    const { code, out } = await seed(...answers);
    assert.equal(code, 1);
    assert.match(out, message);
  }
  assert.equal(await User.countDocuments(), 1);
});

test("restoreBackup: check, restore, replace, and every refusal", async () => {
  const db = mongoose.connection.db as NonNullable<typeof mongoose.connection.db>;
  const { encrypted } = await createEncryptedBackup(db, KEY);
  const name = "umut-2026-01-01T03-00-00Z.umbk";
  await writeFile(path.join(dir, name), encrypted);
  const env = { BACKUP_ENCRYPTION_KEY: KEY, BACKUP_DIR: dir };
  const restore = (args: string[], input = "", more = {}) => run("scripts/restoreBackup.ts", { args, input, env: { ...env, ...more } });

  const refused = async (result: Promise<{ code: number | null; out: string }>, message: RegExp) => {
    const { code, out } = await result;
    assert.equal(code, 1);
    assert.match(out, message);
  };
  await refused(restore([]), /Usage/);
  await refused(restore([name], "", { BACKUP_ENCRYPTION_KEY: "" }), /BACKUP_ENCRYPTION_KEY is unset/);
  await refused(restore(["nothing"]), /No such file: nothing\n/);
  await refused(restore(["umut-2020-01-01T03-00-00Z.umbk"]), /looked in/);
  await refused(restore([path.join(dir, name)], "", { BACKUP_ENCRYPTION_KEY: "cd".repeat(32) }), /wrong key/);

  // --check never connects
  const check = await restore([name, "--check"], "", { MONGODB_URI: "" });
  assert.equal(check.code, 0);
  assert.match(check.out, /users: 1 documents/);

  await refused(restore([name]), /not empty/);
  await User.updateOne({}, { username: "changed" });
  await refused(restore([name, "--replace"], "wrong\n"), /Cancelled: nothing was changed/);
  assert.equal((await User.findOne())?.username, "changed");
  const done = await restore([path.join(dir, name), "--replace"], "umut-tests-scripts\n");
  assert.equal(done.code, 0);
  assert.match(done.out, /Restored \d+ documents into "umut-tests-scripts"/);
  assert.equal((await User.findOne())?.username, "teo");
});

test("seedContent: fills an empty site, never what was edited, unless asked", async () => {
  const seed = (...args: string[]) => run("seed/seedContent.ts", { args });
  await Settings.deleteMany({});
  const first = await seed();
  assert.equal(first.code, 0, first.out);
  assert.match(first.out, /Programmes: 3 created, 0 already there/);
  assert.match(first.out, /Settings: filled/);
  // Never invented
  assert.equal(await Programme.countDocuments({ priceFrom: { $exists: true } }), 0);
  assert.equal(await mongoose.connection.collection("temoignages").countDocuments(), 0);

  assert.equal(await Programme.countDocuments({ "i18n.en.title": /./, "i18n.tr.title": /./ }), 3);
  assert.equal(await Faq.countDocuments({ $or: [{ "i18n.en.answer": "" }, { "i18n.tr.answer": "" }] }), 0);

  await Programme.updateOne({ slug: "coaching-individuel" }, { title: "Mon titre" });
  await Settings.updateOne({ key: "site" }, { "about.title": "Mon histoire", city: "Bellegarde-sur-Valserine et alentours" });
  await Settings.collection.updateOne({ key: "site" }, { $set: { "i18n.tr.pricingTerms": null } });
  const again = await seed();
  assert.match(again.out, /Programmes: 0 created, 3 already there/);
  assert.match(again.out, /Settings: already filled in/);
  assert.equal((await Programme.findOne({ slug: "coaching-individuel" }))?.title, "Mon titre");
  assert.equal((await Settings.findOne())?.city, "Bellegarde-sur-Valserine et alentours");
  assert.equal((await Settings.findOne())?.about?.title, "Mon histoire");

  // A site seeded by the first versions
  await Programme.updateOne(
    { slug: "coaching-individuel" },
    { $set: { title: "Coaching individuel", priceFrom: 80 }, $unset: { i18n: "" } },
  );
  await Programme.create({ title: "Nutrition", slug: "nutrition", format: "en-ligne" });
  await Faq.updateOne({}, { $unset: { i18n: "" } });
  await Faq.create({ question: "Comment se passe le coaching en ligne ?", answer: "x" });
  await Settings.updateOne(
    { key: "site" },
    { city: "Bellegarde-sur-Valserine", gym: "Profit Valserhône", "about.text": "Je m'entraîne en musculation depuis 10 ans" },
  );
  // A term withdrawn since: only this one goes, in the three languages
  await Settings.updateOne(
    { key: "site" },
    {
      pricingTerms: ["Mon tarif", "Sans engagement de durée "],
      "i18n.en.pricingTerms": ["No minimum commitment"],
    },
  );
  const upgraded = await seed();
  for (const line of [
    /offer renamed, price removed/,
    /1 retired offer\(s\) hidden/,
    /English and Turkish added to 1/,
    /1 outdated question\(s\) hidden/,
    /outdated term removed from pricingTerms/,
  ])
    assert.match(upgraded.out, line);
  assert.equal((await Programme.findOne({ slug: "nutrition" }))?.visible, false);
  assert.deepEqual([...((await Settings.findOne())?.pricingTerms ?? [])], ["Mon tarif"]);
  assert.equal((await Settings.findOne())?.gym, "");
  assert.match((await Settings.findOne())?.city ?? "", /Genève/);

  const reset = await seed("--overwrite");
  assert.match(reset.out, /Programmes: 0 created, 3 reset/);
  assert.match(reset.out, /1 retired offer\(s\) deleted/);
  assert.notEqual((await Settings.findOne())?.about?.title, "Mon histoire");
  assert.equal((await Programme.findOne({ slug: "coaching-individuel" }))?.title, "Coaching one to one");

  assert.equal((await run("seed/seedContent.ts", { env: { MONGODB_URI: "" } })).code, 1);
});

test("no file escapes the coverage", async () => {
  // Node only measures the files that were loaded: load them all, except the ones started above
  const src = path.resolve(import.meta.dirname, "../src");
  const files = (await readdir(src, { recursive: true })).filter((file) => file.endsWith(".ts"));
  const started = ["index.ts", "scripts/restoreBackup.ts", "seed/seedContent.ts", "seed/seedUser.ts"];
  process.env.UPLOAD_DIR = path.join(dir, "uploads");
  for (const file of started) assert.ok(files.includes(file), file);
  for (const file of files) if (!started.includes(file)) await import(path.join(src, file));
});
