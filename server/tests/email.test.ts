// Emails: nothing is ever really sent here
import assert from "node:assert/strict";
import { test } from "node:test";
import { createMailer, emailConfig, escapeHtml } from "../src/email/mailer.js";
import { backupEmail, contactEmail, resetPasswordEmail } from "../src/email/templates.js";

const email = { to: "a@example.test", subject: "Sujet", text: "Texte", html: "<p>Texte</p>" };

test("without a key, emails go to the logs", async (t) => {
  const log = t.mock.method(console, "log", () => {});
  const mailer = createMailer({ from: "x" });
  assert.equal(mailer.delivers, false);
  await mailer.send(email);
  assert.match(String(log.mock.calls[0]?.arguments[0]), /Reply-To: -\nSubject: Sujet\n\nTexte\n---/);
  await mailer.send({ ...email, replyTo: "b@example.test", attachments: [{ filename: "f.umbk", content: Buffer.from("") }] });
  assert.match(String(log.mock.calls[1]?.arguments[0]), /Reply-To: b@example\.test[\s\S]*Attachments: f\.umbk/);
});

test("with a key, emails go to Resend, and a refusal is an error", async (t) => {
  let answer = Response.json({ id: "1" });
  const fetched = t.mock.method(globalThis, "fetch", async () => answer);
  const mailer = createMailer({ apiKey: "re_test", from: "umut. <a@example.test>" });
  assert.equal(mailer.delivers, true);
  await mailer.send(email);
  const [url, init] = fetched.mock.calls[0]?.arguments as unknown as [string, RequestInit];
  assert.match(String(url), /resend\.com\/emails/);
  assert.equal(JSON.parse(String(init.body)).subject, "Sujet");
  answer = Response.json({ name: "validation_error", message: "domain not verified", statusCode: 403 }, { status: 403 });
  await assert.rejects(mailer.send(email), /Resend refused the email: domain not verified/);
});

test("settings: links never have a double slash", () => {
  process.env.SITE_URL = " https://example.test// ";
  process.env.CONTACT_EMAIL = " ";
  assert.deepEqual(emailConfig(), { siteUrl: "https://example.test", contactEmail: undefined });
  delete process.env.SITE_URL;
  assert.equal(emailConfig().siteUrl, "http://localhost:4321");
});

test("what a visitor typed is escaped", () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  const contact = contactEmail({ name: "<i>", email: "a@b.fr", phone: "06", goal: "", message: "<b>" }, "https://x/admin");
  assert.doesNotMatch(contact.html, /<i>|<b>/);
  assert.match(contact.text, /Téléphone\s: 06/);
  assert.doesNotMatch(contact.text, /Objectif/);
  assert.doesNotMatch(resetPasswordEmail("<i>", "https://x").html, /<i>/);
  assert.match(backupEmail("f.umbk", 3, "1 MB").text, /3 documents, 1 MB/);
});
