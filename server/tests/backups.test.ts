// Encrypted backups: archive format, service, /api/backups and restoring
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import {
  createEncryptedBackup,
  decryptArchive,
  encryptArchive,
  exportDatabase,
  isValidBackupKey,
  readArchive,
  restoreArchive,
} from "../src/backups/archive.js";
import {
  backupConfig,
  backupFileName,
  createBackupService,
  isBackupFileName,
  MAX_EMAILED_BYTES,
  scheduleBackups,
} from "../src/backups/service.js";
import { mailer } from "../src/email/mailer.js";
import { BackupLog, BackupSettings, getBackupSettings } from "../src/models/Backup.js";
import { backupRouter } from "../src/routes/backup.routes.js";
import { createAccount, until, useApi, useDatabase } from "./helpers.js";

const KEY = "ab".repeat(32);
const dir = await mkdtemp(path.join(tmpdir(), "umut-backups-"));
const config = { key: KEY, dir, cron: "0 3 * * *", timezone: "Europe/Paris", retention: 3 };
const service = createBackupService(config);
const off = createBackupService({ ...config, key: undefined, dir: path.join(dir, "missing") });

useDatabase("backups");
const call = useApi(() => ({
  "/backups": backupRouter(service, { cron: "0 3 * * *", timezone: "Europe/Paris" }),
  "/off": backupRouter(off, null),
}));
after(() => rm(dir, { recursive: true, force: true }));

let dev = "";
let admin = "";
before(async () => {
  dev = (await createAccount("dev", "teo")).token;
  admin = (await createAccount("admin")).token;
});
const db = () => mongoose.connection.db as NonNullable<typeof mongoose.connection.db>;
const setMode = async (mode: string, recipients: string[] = []) => {
  await getBackupSettings();
  await BackupSettings.updateOne({ key: "backups" }, { mode, recipients });
};

test("an archive opens only with its key, and only if untouched", () => {
  const plain = Buffer.from("données");
  const file = encryptArchive(plain, KEY);
  assert.ok(!file.includes(plain));
  assert.deepEqual(decryptArchive(file, KEY), plain);
  assert.throws(() => decryptArchive(file, "cd".repeat(32)), /wrong key or corrupted/);
  file[file.length - 1]! ^= 1;
  assert.throws(() => decryptArchive(file, KEY), /wrong key or corrupted/);
  assert.throws(() => decryptArchive(Buffer.from("hello world"), KEY), /not a umut/);
  assert.throws(() => encryptArchive(plain, "ab"), /64 hexadecimal/);
  assert.equal(isValidBackupKey(KEY), true);
  assert.equal(isValidBackupKey("z".repeat(64)), false);
});

test("the whole database survives a backup and a restore", async () => {
  const _id = new mongoose.Types.ObjectId();
  const at = new Date("2026-01-02T03:04:05.678Z");
  await db().collection("notes").insertOne({ _id, at, text: "été", n: 1.5 });
  await db().collection("notes").insertOne({ text: "deux" });
  const { encrypted, documentCount } = await createEncryptedBackup(db(), KEY);
  assert.equal(documentCount, 4);
  assert.equal(readArchive(encrypted, KEY).get("notes")?.length, 2);

  await assert.rejects(restoreArchive(db(), encrypted, KEY), /not empty/);
  await db()
    .collection("notes")
    .updateOne({ _id }, { $set: { text: "changé" } });
  await db().collection("others").insertOne({ kept: true });
  assert.deepEqual(await restoreArchive(db(), encrypted, KEY, { replace: true }), { users: 2, notes: 2 });
  const back = await db().collection("notes").findOne({ _id });
  assert.deepEqual([back?.text, back?.at, back?.n], ["été", at, 1.5]);
  // Collections the backup does not know are left alone
  assert.equal(await db().collection("others").countDocuments(), 1);

  const other = mongoose.connection.useDb("umut-tests-backups-empty").db as ReturnType<typeof db>;
  assert.deepEqual(await restoreArchive(other, encrypted, KEY), { users: 2, notes: 2 });
  await other.dropDatabase();
  assert.equal(readArchive((await createEncryptedBackup(other, KEY)).encrypted, KEY).size, 0);
});

test("MongoDB's own collections are left out", async () => {
  // A view makes MongoDB keep its definition in system.views
  await db().createCollection("aView", { viewOn: "notes", pipeline: [] });
  const { documentCount } = await exportDatabase(db());
  assert.equal(documentCount, 5);
  await db().collection("aView").drop();
});

test("configuration: defaults, values, and a bad key stops the start", (t) => {
  const names = ["BACKUP_ENCRYPTION_KEY", "BACKUP_DIR", "BACKUP_CRON", "BACKUP_TIMEZONE", "BACKUP_RETENTION"];
  const saved = names.map((name) => [name, process.env[name]] as const);
  t.after(() => {
    for (const [name, value] of saved)
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
  });
  for (const name of names) delete process.env[name];
  assert.deepEqual(backupConfig(), { key: undefined, dir: "./backups", cron: "0 3 * * *", timezone: "Europe/Paris", retention: 14 });
  Object.assign(process.env, {
    BACKUP_ENCRYPTION_KEY: ` ${KEY} `,
    BACKUP_DIR: "/b",
    BACKUP_CRON: "off",
    BACKUP_TIMEZONE: "UTC",
    BACKUP_RETENTION: "5",
  });
  assert.deepEqual(backupConfig(), { key: KEY, dir: "/b", cron: "off", timezone: "UTC", retention: 5 });
  for (const bad of ["0", "x", "1.5"]) {
    process.env.BACKUP_RETENTION = bad;
    assert.equal(backupConfig().retention, 14);
  }
  process.env.BACKUP_ENCRYPTION_KEY = "short";
  assert.throws(backupConfig, /64 hexadecimal/);
});

test("file names", () => {
  const name = backupFileName(new Date("2026-12-08T03:00:00.123Z"));
  assert.equal(name, "umut-2026-12-08T03-00-00Z.umbk");
  assert.equal(isBackupFileName(name), true);
  assert.equal(isBackupFileName("../../etc/passwd"), false);
});

test("the first settings come from BACKUP_EMAIL", async (t) => {
  t.after(() => delete process.env.BACKUP_EMAIL);
  delete process.env.BACKUP_EMAIL;
  await BackupSettings.deleteMany({});
  assert.equal((await getBackupSettings()).mode, "server");
  await BackupSettings.deleteMany({});
  process.env.BACKUP_EMAIL = " A@example.test, ,b@example.test";
  const settings = await getBackupSettings();
  assert.deepEqual([settings.mode, [...settings.recipients]], ["email", ["a@example.test", "b@example.test"]]);
});

test("backups are kept, never overwritten, and the oldest go", async (t) => {
  t.mock.method(console, "log", () => {});
  await setMode("server");
  assert.deepEqual(await off.list(), []);
  const now = new Date("2026-01-01T03:00:00Z");
  const names = [];
  for (let i = 0; i < 3; i++) names.push((await service.run("manual", { by: "teo", now }))?.name);
  assert.deepEqual(names, ["umut-2026-01-01T03-00-00Z.umbk", "umut-2026-01-01T03-00-00Z-1.umbk", "umut-2026-01-01T03-00-00Z-2.umbk"]);
  await service.run("scheduled", { now: new Date("2026-01-02T03:00:00Z") });
  const kept = (await service.list()).map((file) => file.name);
  assert.equal(kept.length, 3);
  assert.equal(kept[0], "umut-2026-01-02T03-00-00Z.umbk");
  assert.ok(await service.read(kept[0] as string));
  assert.equal(await service.read("umut-2020-01-01T03-00-00Z.umbk"), null);
  assert.equal(await service.read("../secret"), null);

  // Two in the same second with room for one: the one just made stays
  const single = createBackupService({ ...config, dir: path.join(dir, "single"), retention: 1 });
  await single.run("manual", { now });
  const last = await single.run("manual", { now });
  assert.deepEqual(
    (await single.list()).map((file) => file.name),
    [last?.name],
  );

  await setMode("off");
  assert.equal(await service.run("scheduled"), null);
  await assert.rejects(off.run("manual"), /disabled/);
});

test("email mode: the copy is sent, and its failure never loses the backup", async (t) => {
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  await setMode("email", ["a@example.test"]);
  assert.match((await service.run("manual"))?.error ?? "", /RESEND_API_KEY/);

  Object.defineProperty(mailer, "delivers", { value: true, configurable: true });
  t.after(() => Object.defineProperty(mailer, "delivers", { value: false, configurable: true }));
  const sent = t.mock.method(mailer, "send", async () => {});
  const log = await service.run("manual");
  assert.deepEqual([[...(log?.emailedTo ?? [])], log?.error], [["a@example.test"], ""]);
  const email = sent.mock.calls[0]?.arguments[0];
  assert.equal(email?.attachments?.[0]?.filename, log?.name);
  assert.ok(readArchive(email?.attachments?.[0]?.content as Buffer, KEY).has("users"));

  await service.run("download");
  assert.equal(sent.mock.callCount(), 1);

  sent.mock.mockImplementation(async () => {
    throw new Error("quota");
  });
  const failed = await service.run("manual");
  assert.deepEqual([failed?.ok, failed?.error, failed?.emailedTo.length], [true, "Copie par e-mail échouée\u202f: quota", 0]);

  // Random bytes don't compress: too big for an email
  const { randomBytes } = await import("node:crypto");
  const chunks = Math.ceil(MAX_EMAILED_BYTES / 10_000_000) + 1;
  for (let i = 0; i < chunks; i++)
    await db()
      .collection("big")
      .insertOne({ data: randomBytes(10_000_000) });
  assert.match((await service.run("manual"))?.error ?? "", /Trop lourde/);
  await db().collection("big").drop();
  assert.equal(sent.mock.callCount(), 2);
});

test("a failed backup is logged and still reported", async (t) => {
  const file = path.join(dir, "a-file");
  await writeFile(file, "");
  await setMode("server");
  await assert.rejects(createBackupService({ ...config, dir: path.join(file, "x") }).run("manual"), /ENOTDIR/);
  assert.equal((await BackupLog.findOne().sort({ createdAt: -1 }))?.ok, false);

  // Even when the failure itself cannot be logged
  t.mock.method(BackupLog, "create", async () => {
    throw new Error("no log");
  });
  await assert.rejects(createBackupService({ ...config, dir: path.join(file, "x") }).run("manual"), /ENOTDIR/);
});

test("without a connection there is nothing to back up", async (t) => {
  const { connection } = mongoose;
  const settings = await getBackupSettings();
  t.mock.method(BackupSettings, "findOne", async () => settings);
  t.mock.method(BackupLog, "create", async () => ({}));
  const { db } = connection;
  t.after(() => Object.assign(connection, { db }));
  Object.assign(connection, { db: undefined });
  await assert.rejects(service.run("manual"), /Not connected/);
});

test("the schedule runs the backup, and an error does not stop it", async (t) => {
  assert.equal(scheduleBackups(off, "0 3 * * *", "UTC"), null);
  assert.equal(scheduleBackups(service, "off", "UTC"), null);
  const logged = t.mock.method(console, "error", () => {});
  let runs = 0;
  const job = scheduleBackups(
    {
      ...service,
      run: async (trigger) => {
        assert.equal(trigger, "scheduled");
        if (++runs === 2) throw new Error("disk full");
        return null;
      },
    },
    "0 3 * * *",
    "UTC",
  );
  await job?.trigger();
  await job?.trigger();
  job?.stop();
  assert.equal(runs, 2);
  await until(() => logged.mock.callCount() === 1);
});

test("/api/backups is for the developer only", async () => {
  assert.equal((await call("GET", "/backups")).status, 401);
  assert.equal((await call("GET", "/backups", { token: admin })).status, 403);
  assert.equal((await call("POST", "/backups", { token: admin })).status, 403);
  assert.equal((await call("GET", `/backups/${(await service.list())[0]?.name}`, { token: admin })).status, 403);
});

test("/api/backups: settings, a run, the history and the file", async (t) => {
  t.mock.method(console, "log", () => {});
  const put = (body?: unknown) => call("PUT", "/backups/settings", { token: dev, body });
  assert.equal((await put()).status, 400);
  assert.equal((await put({ mode: "sometimes" })).status, 400);
  assert.equal((await put({ mode: "email" })).status, 400);
  assert.equal((await put({ mode: "email", recipients: ["x"] })).status, 400);
  assert.deepEqual((await put({ mode: "email", recipients: [" A@Example.test ", "", 3] })).json, {
    mode: "email",
    recipients: ["a@example.test"],
  });
  assert.deepEqual((await put({ mode: "server" })).json, { mode: "server", recipients: [] });

  assert.equal((await call("POST", "/off", { token: dev })).status, 409);
  for (const { name } of await service.list()) await rm(path.join(dir, name));
  const { status, json } = await call("POST", "/backups", { token: dev });
  assert.deepEqual([status, json.trigger, json.by], [201, "manual", "teo"]);
  assert.equal((await call("POST", "/backups", { token: dev, body: { download: true } })).json.trigger, "download");

  const state = (await call("GET", "/backups", { token: dev })).json;
  assert.deepEqual([state.enabled, state.retention, state.mailerReady, state.schedule.cron], [true, 3, false, "0 3 * * *"]);
  assert.equal(state.history.find((log: { name: string }) => log.name === json.name).available, true);
  assert.ok(state.history.some((log: { ok: boolean; available: boolean }) => !log.ok && !log.available));

  const file = await call("GET", `/backups/${json.name}`, { token: dev });
  assert.equal(file.status, 200);
  assert.match(file.headers.get("content-disposition") ?? "", /umut-.*\.umbk/);
  assert.equal((await call("GET", "/backups/x", { token: dev })).status, 404);
});
