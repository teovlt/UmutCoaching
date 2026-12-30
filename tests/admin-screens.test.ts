// The screens of /admin: menu, welcome, messages, accounts, backups,
// settings, texts, starting gallery
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { $, type Call, fakeApi, fire, goTo, html, media, NodeFormData, until, visited } from "./dom.ts";
import { pageTexts } from "../src/i18n/pages.ts";
import type { AdminUser, Role } from "../src/lib/admin/roles.ts";
import { aboutFields, type FieldDef, settingsFields } from "../src/lib/admin/schemas.ts";
import { textFields } from "../src/lib/admin/texts.ts";
import { startAccounts } from "../src/scripts/admin/accounts.ts";
import { clearToken, currentUser, getToken, setToken } from "../src/scripts/admin/api.ts";
import { startDocumentation } from "../src/scripts/admin/documentation.ts";
import { startBackups } from "../src/scripts/admin/backups.ts";
import { startCollections } from "../src/scripts/admin/collection.ts";
import { startGalleryStarters } from "../src/scripts/admin/galleryStarters.ts";
import { startHome } from "../src/scripts/admin/home.ts";
import { startAdminLayout } from "../src/scripts/admin/layout.ts";
import { startMessages } from "../src/scripts/admin/messages.ts";
import { startSettings } from "../src/scripts/admin/settings.ts";
import { startTexts } from "../src/scripts/admin/texts.ts";

type Reply = unknown | ((call: Call) => unknown);
/** Answers by « GET /path »; an Error message fails the call, null is an empty answer */
let replies: Record<string, Reply> = {};
let calls: Call[] = [];
const serve = (more: typeof replies) => Object.assign(replies, more);
const last = (method: string) => calls.findLast((call) => call.method === method);

// The page asks who is signed in only once: the same account, changed by the tests
setToken("jeton");
fakeApi(() => Response.json({ user: { id: "me", username: "umut", email: "umut@example.test", role: "admin" } }));
const me = await currentUser();
const signInAs = (role: Role) => Object.assign(me, { id: "me", username: "umut", email: "umut@example.test", role });

beforeEach(() => {
  setToken("jeton");
  goTo("/admin");
  visited.length = 0;
  html("");
  signInAs("admin");
  replies = {};
  calls = fakeApi((call) => {
    const key = `${call.method} ${call.path.replace("/api", "")}`;
    if (!(key in replies)) return Response.json({ message: `Rien de prévu : ${key}` }, { status: 400 });
    const reply = replies[key];
    const value = typeof reply === "function" ? reply(call) : reply;
    if (value instanceof Error) return Response.json({ message: value.message }, { status: 400 });
    if (value instanceof Response) return value;
    return value === null ? new Response(null, { status: 204 }) : Response.json(value);
  });
});
const refused = new Error("Refusé, désolé");
const spaces = (text: string | null | undefined) => (text ?? "").replace(/[\u00a0\u202f]/g, " ");
const text = (selector: string) => spaces($(selector).textContent);
const texts = (selector: string) => [...document.querySelectorAll(selector)].map((el) => spaces(el.textContent));
const input = (selector: string) => $<HTMLInputElement>(selector);
const toasts = (kind: string) => texts(`.admin-toast--${kind}`);
const confirm = async (kind: "danger" | "secondary") => {
  await until(() => document.querySelector("dialog"));
  fire($(`dialog .admin-btn--${kind}`), "click");
};
const pause = () => new Promise((resolve) => setTimeout(resolve, 10));

// ---- Menu

const layout = (
  code = `<button data-menu-button aria-expanded="false"><i data-menu-open-icon></i><i data-menu-close-icon hidden></i></button>
  <nav data-sidebar><a href="/admin" id="first">A</a><a href="/admin/x" data-dev-only hidden>B</a><button data-logout id="last"></button></nav>
  <span data-unread-badge hidden><b data-unread-count></b></span>`,
) => {
  html(code);
  startAdminLayout();
};
const expanded = () => $("[data-menu-button]").getAttribute("aria-expanded");
const key = (name: string, more = {}) => fire(document, "keydown", { key: name, ...more });

test("menu: opens, keeps the keyboard inside, closes on Escape", async () => {
  serve({ "GET /messages": [] });
  layout();
  const button = $("[data-menu-button]");
  assert.equal(key("Escape").defaultPrevented, false);
  fire(button, "click");
  assert.deepEqual([expanded(), $("[data-sidebar]").hasAttribute("data-open"), document.activeElement?.id], ["true", true, "first"]);
  assert.deepEqual([$("[data-menu-open-icon]").hidden, $("[data-menu-close-icon]").hidden], [true, false]);
  assert.equal(document.body.classList.contains("admin--menu-open"), true);
  key("a");
  assert.equal(key("Tab").defaultPrevented, false);
  $("#last").focus();
  assert.equal(key("Tab").defaultPrevented, true);
  assert.equal(document.activeElement, button);
  key("Tab", { shiftKey: true });
  assert.equal(document.activeElement?.id, "last");
  key("Escape");
  assert.deepEqual([expanded(), document.activeElement], ["false", button]);
  fire(button, "click");
  $("#first").focus();
  media.listeners.get("(max-width: 63.99rem)")?.({ matches: false });
  assert.deepEqual([expanded(), document.activeElement?.id], ["false", "first"]);
});

test("menu: unread messages, developer screens, signing out", async () => {
  serve({ "GET /messages": [{ read: false }, { read: true }, { read: false }] });
  let shared = 0;
  document.addEventListener("admin:unread-loaded", (event) => (shared = (event as CustomEvent<number>).detail), { once: true });
  layout();
  await until(() => text("[data-unread-count]") === "2");
  assert.deepEqual([shared, $("[data-unread-badge]").hidden, $("[data-dev-only]").hidden], [2, false, true]);
  document.dispatchEvent(new CustomEvent("admin:unread", { detail: 0 }));
  assert.equal($("[data-unread-badge]").hidden, true);

  signInAs("dev");
  serve({ "GET /messages": refused });
  layout();
  await until(() => !$("[data-dev-only]").hidden);
  await pause();
  assert.equal($("[data-unread-badge]").hidden, true);
  fire($("[data-logout]"), "click");
  assert.deepEqual([getToken(), visited], [null, ["/admin/connexion"]]);
});

test("menu: the login page has none", async () => {
  clearToken();
  layout("<p></p>");
  media.listeners.get("(max-width: 63.99rem)")?.({ matches: true });
  document.dispatchEvent(new CustomEvent("admin:unread", { detail: 3 }));
  assert.equal(calls.length, 0);
  // Opened with neither icons nor links
  layout(`<button data-menu-button aria-expanded="false"></button><nav data-sidebar></nav>`);
  fire($("button"), "click");
  assert.equal(expanded(), "true");
});

// ---- Welcome screen

const home = (
  code = `<h1>Bonjour<span data-greet-name></span></h1><b data-stat="messages"></b><b data-stat="temoignages"></b><b data-stat="programmes"></b><b data-stat="videos"></b>
  <p data-ready-count></p><i data-ready-bar></i><ul data-ready-list></ul><ul data-last-list></ul><a data-welcome-messages><b data-welcome-unread></b></a>`,
) => {
  html(code);
  startHome();
};
const emptySite = {
  "GET /settings": {},
  "GET /messages": [],
  "GET /temoignages/admin": [],
  "GET /programmes/admin": [],
  "GET /videos/admin": [],
};

test("welcome: an empty site lists what is left to do", async () => {
  serve(emptySite);
  home();
  await until(() => texts("[data-ready-list] li").length === 8);
  assert.deepEqual([text("h1"), text("[data-ready-count]"), $("[data-ready-bar]").style.width], ["Bonjour Umut", "0 sur 8", "0%"]);
  assert.match(texts(".admin-todo__detail").join(), /Il manque : nom, statut, SIRET, adresse, assurance, hébergeur\./);
  assert.match(text("[data-last-list]"), /Pas encore de message/);
  assert.equal(text('[data-stat="videos"]'), "0");
});

test("welcome: what is done goes last; only what is online counts", async () => {
  const now = new Date().toISOString();
  const legal = Object.fromEntries(["name", "status", "siret", "address", "insurance", "host"].map((name) => [name, "ok"]));
  serve({
    "GET /settings": { email: "a@b.fr", socials: [{ url: "https://x" }], photos: { hero: { url: "/h" } }, legal },
    "GET /messages": [
      { id: "1", name: " léa", goal: "Force", message: "<b>Bonjour</b>", read: false, createdAt: now },
      { id: "2", name: "Tom", read: true, createdAt: "2020-01-02T12:00:00Z" },
      ...["3", "4"].map((id) => ({ id, name: id, read: true, createdAt: "2020-01-01T12:00:00Z" })),
    ],
    "GET /temoignages/admin": [{ consent: true, hero: true }, { consent: true, visible: false }, {}],
    "GET /programmes/admin": [{}, { visible: false }],
    "GET /videos/admin": [{ file: { url: "/v" } }, {}],
  });
  home();
  await until(() => texts("[data-ready-list] li").length === 8);
  assert.deepEqual(texts("[data-stat]"), ["1", "1", "1", "1"]);
  assert.deepEqual([text("[data-ready-count]"), $("[data-ready-bar]").style.width], ["7 sur 8", "88%"]);
  assert.match(texts("[data-ready-list] li")[0] ?? "", /À propos.*à faire.*Compléter/);
  assert.match(texts("[data-ready-list] li")[1] ?? "", /\(fait\)$/);
  assert.equal(texts("[data-last-list] li").length, 3);
  assert.match(texts("[data-last-list] li")[0] ?? "", /^L.*Nouveau.*Force · <b>Bonjour<\/b>$/);
  assert.match(texts("[data-last-list] li")[1] ?? "", /2 janvier$/);

  serve({ "GET /settings": { phone: "06", photos: { about: { url: "/a" } } } });
  home();
  await until(() => /téléphone.*fait/.test(texts(".admin-todo.is-done").join()));
  assert.match(texts(".admin-todo.is-done").join(), /À propos/);

  const unread = (count: number) => {
    document.dispatchEvent(new CustomEvent("admin:unread-loaded", { detail: count }));
    return text("[data-welcome-unread]");
  };
  assert.match(unread(1), /1 nouveau message /);
  assert.match(unread(2), /2 nouveaux messages /);
  assert.equal($("[data-welcome-messages]").classList.contains("has-unread"), true);
  assert.equal(unread(0), "Aucun nouveau message");
});

test("welcome: a failure is told, a page with missing blocks does not break", async () => {
  serve({ ...emptySite, "GET /videos/admin": refused });
  home();
  await until(() => /Refusé/.test(text("[data-ready-list]")));
  home("<p></p>");
  await pause();
  serve({ "GET /videos/admin": [] });
  home("<p></p>");
  await pause();
  document.dispatchEvent(new CustomEvent("admin:unread-loaded", { detail: 1 }));
  home("<ul data-ready-list></ul>");
  await until(() => texts("li").length === 8);
  Object.assign(me, { username: "" });
  home();
  await until(() => texts("[data-ready-list] li").length === 8);
  assert.equal(text("h1"), "Bonjour");
});

// ---- Messages

const message = (id: string, more = {}) => ({
  id,
  name: `Nom ${id}`,
  email: `${id}@example.test`,
  phone: "",
  goal: "",
  message: "Bonjour",
  read: false,
  createdAt: "2026-01-02T12:00:00Z",
  ...more,
});
const messages = async (list: unknown[]) => {
  serve({ "GET /messages": list });
  html("<p data-status></p><ol data-messages></ol>");
  startMessages();
  await until(() => document.querySelector("[data-messages] li"));
};
const inRow = (id: string, selector: string) => $(`li[data-id="${id}"] ${selector}`);

test("messages: contact links, marked as read", async () => {
  let unread = -1;
  const listen = (event: Event) => (unread = (event as CustomEvent<number>).detail);
  document.addEventListener("admin:unread", listen);
  await messages([message("a", { phone: "+33 6 31-00", goal: "Force", message: "<b>x</b>" }), message("b"), message("c", { read: true })]);
  assert.equal(text("[data-status]"), "3 messages, dont 2 nouveaux.");
  assert.equal(unread, 2);
  assert.deepEqual(
    [...document.querySelectorAll<HTMLAnchorElement>("[data-id=a] a")].map((a) => a.getAttribute("href")),
    ["mailto:a@example.test", "tel:+33631" + "00"],
  );
  assert.match(spaces(inRow("a", ".admin-message__body").textContent), /^Objectif : Force<b>x<\/b>$/);

  serve({ "PATCH /messages/a": message("a", { read: true }), "PATCH /messages/b": refused });
  fire(inRow("a", "[data-action=toggle]"), "click");
  await until(() => unread === 1);
  assert.deepEqual(last("PATCH")?.body, { read: true });
  assert.equal(document.activeElement, inRow("a", "[data-action=toggle]"));
  assert.match(inRow("a", "[data-action=toggle]").textContent, /comme nouveau/);
  fire(inRow("b", "[data-action=toggle]"), "click");
  await until(() => toasts("error").length === 1);
  document.removeEventListener("admin:unread", listen);
});

test("messages: deleted after a yes, down to the empty list", async () => {
  await messages([message("a"), message("b")]);
  const remove = (id: string) => fire(inRow(id, ".admin-btn--danger-soft"), "click");
  serve({ "DELETE /messages/a": refused, "DELETE /messages/b": null });
  remove("a");
  await confirm("secondary");
  await pause();
  assert.equal(last("DELETE"), undefined);
  remove("a");
  await confirm("danger");
  await until(() => toasts("error").length === 1);
  remove("b");
  await confirm("danger");
  await until(() => texts("li").length === 1);
  assert.equal(document.activeElement, inRow("a", "[data-action=toggle]"));
  assert.equal(text("[data-status]"), "1 message, dont 1 nouveau.");
  serve({ "DELETE /messages/a": null });
  remove("a");
  await confirm("danger");
  await until(() => document.querySelector(".admin-empty"));
  assert.deepEqual([document.activeElement, text("[data-status]")], [$("[data-status]"), ""]);
});

test("messages: a list that cannot be loaded says so", async () => {
  serve({ "GET /messages": refused });
  html("<p data-status>Chargement…</p><ol data-messages></ol>");
  startMessages();
  await until(() => toasts("error").length === 1);
  assert.equal(text("[data-status]"), "");
});

// ---- Accounts

const account = (id: string, role: Role): AdminUser => ({ id, username: `nom-${id}`, email: `${id}@example.test`, role, createdAt: "" });
const PASSWORD = "un mot de passe long";
const accounts = async ({ role = "admin" as Role, buttons = true, roleField = true, error = false, id = "" } = {}) => {
  signInAs(role);
  serve({ "GET /users": error ? refused : [{ ...me }, account("a", "admin"), account("d", "dev")] });
  const submit = buttons ? '<button type="submit"></button>' : "";
  html(`<p data-status></p><ul data-accounts></ul>
    <form data-me-form id="${id}"><input name="username" required /><input name="email" /><input name="currentPassword" /><div data-error></div>${submit}</form>
    <form data-password-form><input name="currentPassword" required /><input name="newPassword" /><div data-error></div>${submit}</form>
    <form data-create-form><input name="username" required /><input name="email" /><input name="password" />
      ${roleField ? '<div data-role-field hidden><select name="role"><option value="admin"></option><option value="dev"></option></select></div>' : ""}<div data-error></div>${submit}</form>`);
  startAccounts();
  await until(() => document.querySelector("[data-accounts] li, .admin-toast--error"));
};
const form = (name: string) => {
  const root = $(`[data-${name}-form]`);
  return {
    set: (values: Record<string, string>) => {
      for (const [field, value] of Object.entries(values)) $<HTMLInputElement>(`[name=${field}]`, root).value = value;
    },
    get: (field: string) => $<HTMLInputElement>(`[name=${field}]`, root).value,
    send: () => fire(root, "submit"),
    error: () => spaces($("[data-error]", root).textContent),
  };
};
const removable = () => texts("[data-accounts] li").filter((row) => row.endsWith("Supprimer")).length;

test("accounts: an admin manages admins, a developer everyone, nobody themself", async () => {
  await accounts();
  assert.equal(text("[data-status]"), "3 comptes.");
  assert.match(texts("[data-accounts] li")[0] ?? "", /C’est vous$/);
  assert.deepEqual([removable(), $("[data-role-field]").hidden], [1, true]);
  assert.deepEqual([form("me").get("username"), form("me").get("email")], ["umut", "umut@example.test"]);
  await accounts({ role: "dev" });
  assert.deepEqual([removable(), $("[data-role-field]").hidden], [2, false]);
});

test("accounts: the manual's shortcuts lead to the right form", async () => {
  goTo("/admin/comptes#rien");
  await accounts();
  goTo("/admin/comptes#me");
  const { scrollIntoView } = Element.prototype;
  const seen: string[] = [];
  Element.prototype.scrollIntoView = function () {
    seen.push(this.id);
  };
  await accounts({ id: "me" });
  Element.prototype.scrollIntoView = scrollIntoView;
  assert.deepEqual(seen, ["me"]);
});

test("accounts: deleted after a yes", async () => {
  await accounts({ role: "dev" });
  const remove = () => fire($("[data-accounts] button"), "click");
  remove();
  await confirm("secondary");
  await pause();
  assert.equal(last("DELETE"), undefined);
  serve({ "DELETE /users/a": refused });
  remove();
  await confirm("danger");
  await until(() => toasts("error").length === 1);
  serve({ "DELETE /users/a": null });
  remove();
  await confirm("danger");
  await until(() => text("[data-status]") === "2 comptes.");
  assert.equal(document.activeElement, $("[data-status]"));
  serve({ "DELETE /users/d": null });
  remove();
  await until(() => document.querySelector("dialog"));
  await confirm("danger");
  await until(() => text("[data-status]") === "1 compte.");
});

test("accounts: my details, with the current password", async () => {
  await accounts();
  const mine = form("me");
  mine.set({ username: "" });
  mine.send();
  assert.equal(last("PUT"), undefined);
  mine.set({ username: "nouveau", currentPassword: "x" });
  serve({ "PUT /users/me": refused });
  mine.send();
  await until(() => /Refusé/.test(mine.error()));
  serve({ "PUT /users/me": { ...me, username: "nouveau" } });
  mine.send();
  await until(() => toasts("success").length === 1);
  assert.deepEqual(last("PUT")?.body, { username: "nouveau", email: "umut@example.test", currentPassword: "x" });
  assert.deepEqual([mine.get("currentPassword"), mine.error(), texts("h3")[0]], ["", "", "nouveau"]);
});

test("accounts: my password, keeping this tab signed in", async () => {
  await accounts();
  const mine = form("password");
  mine.send();
  mine.set({ currentPassword: "x", newPassword: "court" });
  mine.send();
  assert.match(mine.error(), /au moins 12/);
  assert.equal(last("PUT"), undefined);
  mine.set({ newPassword: PASSWORD });
  serve({ "PUT /users/me/password": refused });
  mine.send();
  await until(() => /Refusé/.test(mine.error()));
  serve({ "PUT /users/me/password": { token: "frais" } });
  mine.send();
  await until(() => toasts("success").length === 1);
  assert.deepEqual([getToken(), mine.get("newPassword")], ["frais", ""]);
});

test("accounts: a new one, whose type only a developer chooses", async () => {
  await accounts();
  const create = form("create");
  create.send();
  create.set({ username: "sophie", email: "s@example.test", password: "court" });
  create.send();
  assert.match(create.error(), /au moins 12/);
  create.set({ password: PASSWORD, role: "dev" });
  serve({ "POST /users": refused });
  create.send();
  await until(() => /Refusé/.test(create.error()));
  assert.equal((last("POST")?.body as AdminUser).role, "admin");

  await accounts({ role: "dev", buttons: false });
  const asDev = form("create");
  asDev.set({ username: "sophie", email: "s@example.test", password: PASSWORD, role: "dev" });
  serve({ "POST /users": account("s", "dev") });
  asDev.send();
  await until(() => text("[data-status]") === "4 comptes.");
  assert.equal((last("POST")?.body as AdminUser).role, "dev");
  assert.match(toasts("success")[0] ?? "", /en privé/);
});

test("accounts: a list that cannot be loaded says so", async () => {
  await accounts({ error: true, roleField: false });
  assert.equal(text("[data-status]"), "");
  // The screen without the choice of type
  await accounts({ roleField: false });
  assert.equal(text("[data-status]"), "3 comptes.");
});

// ---- Backups

const entry = (more = {}) => ({
  id: "1",
  ok: true,
  trigger: "manual",
  name: "umut-1.umbk",
  documentCount: 12,
  sizeBytes: 2.5 * 1024 * 1024,
  emailedTo: [],
  by: "",
  error: "",
  createdAt: "2026-01-02T03:00:00Z",
  ...more,
});
const overview = (more = {}) => ({
  enabled: true,
  schedule: { cron: "0 3 * * *", timezone: "Europe/Paris" },
  retention: 14,
  mailerReady: false,
  settings: { mode: "server", recipients: [] },
  history: [],
  ...more,
});
const backups = async (data: unknown, { role = "dev" as Role, submit = true } = {}) => {
  signInAs(role);
  serve({ "GET /backups": data });
  html(`<div data-denied hidden></div><div data-screen hidden><div data-disabled hidden></div><b data-state></b>
    <form data-settings>${["off", "server", "email"].map((mode) => `<input type="radio" name="mode" value="${mode}" />`).join("")}
      <div data-recipients-field hidden><input id="backup-recipients" /></div><div data-mailer-warning hidden></div><div data-error></div>${submit ? '<button type="submit"></button>' : ""}</form>
    <i data-schedule></i><i data-recipients></i><i data-retention></i><button data-run></button><button data-download></button><p data-status>Chargement…</p><table><tbody data-history></tbody></table></div>`);
  startBackups();
  await until(() => !$("[data-denied]").hidden || document.querySelector("[data-history] tr, .admin-toast--error"));
};
const cells = (row = 0) =>
  [...(document.querySelectorAll("[data-history] tr")[row]?.querySelectorAll("td") ?? [])].map((cell) => spaces(cell.textContent));

test("backups: closed to an admin account", async () => {
  await backups(overview(), { role: "admin" });
  assert.deepEqual([$("[data-screen]").hidden, calls.length], [true, 0]);
});

test("backups: the state in plain words", async () => {
  await backups(overview());
  assert.deepEqual(
    [text("[data-state]"), text("[data-schedule]"), text("[data-recipients]"), text("[data-retention]")],
    ["Active", "Tous les jours à 03:00 (heure de Paris)", "—", "Les 14 dernières sur le serveur"],
  );
  assert.match(text("[data-history]"), /Aucune sauvegarde/);
  assert.equal(text("[data-status]"), "0 dernière tentative.");
  await backups(
    overview({ schedule: { cron: "0 */6 * * *", timezone: "UTC" }, settings: { mode: "email", recipients: ["a@b.fr", "c@d.fr"] } }),
  );
  assert.deepEqual([text("[data-schedule]"), text("[data-recipients]")], ["« 0 */6 * * * » (UTC)", "a@b.fr, c@d.fr"]);
  assert.deepEqual([$("[data-recipients-field]").hidden, $("[data-mailer-warning]").hidden], [false, false]);
  await backups(overview({ schedule: null, settings: { mode: "email", recipients: [] }, mailerReady: true }));
  assert.match(text("[data-schedule]"), /BACKUP_CRON=off/);
  assert.deepEqual([text("[data-state]"), $("[data-mailer-warning]").hidden], ["Désactivée", true]);
  await backups(overview({ enabled: false, settings: { mode: "off", recipients: [] } }));
  assert.deepEqual(
    [text("[data-schedule]"), $("[data-disabled]").hidden, input("[data-run]").disabled],
    ["Aucune (désactivée)", false, true],
  );
});

test("backups: the history, failures included", async () => {
  await backups(
    overview({
      history: [
        entry({ available: true, by: "teo", emailedTo: ["a@b.fr"] }),
        entry({ trigger: "download", sizeBytes: 2048 }),
        entry({ ok: false, trigger: "scheduled", error: "<b>disque plein</b>" }),
        entry({ sizeBytes: 3 }),
      ],
    }),
  );
  assert.equal(text("[data-status]"), "4 dernières tentatives.");
  assert.deepEqual(cells(0).slice(1), ["Réussie", "Manuelle · E-mail", "12", "2.5 Mo", "Lancée par teo · Envoyée à a@b.fr", ""]);
  assert.deepEqual(cells(1).slice(2, 5), ["Téléchargement · Serveur", "12", "2 Ko"]);
  assert.deepEqual(cells(2).slice(1, 6), ["Échouée", "Automatique", "—", "—", "<b>disque plein</b>"]);
  assert.equal(cells(3)[4], "1 Ko");
  assert.equal(document.querySelectorAll("[data-history] button").length, 1);
});

test("backups: settings are saved, or the refusal explained", async () => {
  await backups(overview(), { submit: false });
  const settings = $("[data-settings]");
  input("[value=server]").checked = false;
  input("[value=email]").checked = true;
  fire(settings, "change");
  assert.equal($("[data-recipients-field]").hidden, false);
  input("#backup-recipients").value = " a@b.fr, c@d.fr ; e@f.fr ";
  serve({ "PUT /backups/settings": refused });
  fire(settings, "submit");
  await until(() => /Refusé/.test(text("[data-error]")));
  assert.deepEqual(last("PUT")?.body, { mode: "email", recipients: ["a@b.fr", "c@d.fr", "e@f.fr"] });

  await backups(overview());
  for (const radio of document.querySelectorAll<HTMLInputElement>("[name=mode]")) radio.checked = false;
  serve({ "PUT /backups/settings": {} });
  fire(settings.isConnected ? settings : $("[data-settings]"), "submit");
  await until(() => toasts("success").length === 1);
  assert.deepEqual(last("PUT")?.body, { mode: "server", recipients: [] });
  await until(() => !$<HTMLButtonElement>("[type=submit]").disabled);
});

test("backups: run now, and what happened", async () => {
  await backups(overview());
  const run = $<HTMLButtonElement>("[data-run]");
  const go = async () => {
    const before = document.querySelectorAll(".admin-toast").length;
    fire(run, "click");
    assert.equal(run.disabled, true);
    await until(() => !run.disabled);
    return texts(".admin-toast")[before];
  };
  serve({ "POST /backups": entry() });
  assert.match((await go()) ?? "", /12 documents, 2\.5 Mo/);
  assert.deepEqual(last("POST")?.body, {});
  serve({ "POST /backups": entry({ error: "Copie par e-mail échouée" }) });
  assert.match((await go()) ?? "", /mais copie par e-mail échouée/);
  serve({ "POST /backups": refused });
  assert.match((await go()) ?? "", /n’a pas marché : Refusé/);
});

test("backups: the file is fetched with the session, then saved", async () => {
  const saved: (string | null)[] = [];
  document.addEventListener("click", (event) => event.preventDefault());
  const create = document.createElement.bind(document);
  document.createElement = ((tag: string) => {
    const el = create(tag);
    if (tag === "a") el.click = () => void saved.push(el.getAttribute("download"));
    return el;
  }) as never;
  await backups(overview({ history: [entry({ available: true, name: "umut-2.umbk" })] }));
  serve({
    "POST /backups": entry(),
    "GET /backups/umut-1.umbk": new Response("fichier"),
    "GET /backups/umut-2.umbk": new Response("", { status: 404 }),
  });
  const button = $<HTMLButtonElement>("[data-download]");
  fire(button, "click");
  await until(() => saved.length === 1 && !button.disabled);
  assert.deepEqual([saved, last("POST")?.body], [["umut-1.umbk"], { download: true }]);
  const file = calls.find((call) => call.path.endsWith("umut-1.umbk"));
  assert.equal(file?.headers.get("Authorization"), "Bearer jeton");
  clearToken();
  fire($("[data-history] button"), "click");
  await until(() => toasts("error").length === 1);
  assert.equal(calls.at(-1)?.headers.get("Authorization"), "Bearer");
  assert.match(toasts("error")[0] ?? "", /404/);
  document.createElement = create;
});

test("backups: a screen that cannot be loaded says so, and can still run", async () => {
  await backups(refused);
  assert.equal(text("[data-status]"), "");
  serve({ "POST /backups": refused });
  fire($("[data-run]"), "click");
  await until(() => toasts("error").length === 3);
  await pause();
  assert.equal(input("[data-run]").disabled, true);
});

// ---- Settings and texts

const controls = (fields: FieldDef[]) =>
  fields
    .map(({ kind, name }) =>
      kind === "image" ? `<input name="${name}.url" /><input name="${name}.alt" />` : `<textarea name="${name}"></textarea>`,
    )
    .join("");
const editor = (attribute: string, fields: FieldDef[], submit = '<button type="submit"></button>') =>
  html(`<div ${attribute}><p data-status></p><form data-form>${controls(fields)}<div data-form-error></div>${submit}</form></div>`);
const area = (name: string) => $<HTMLTextAreaElement>(`[name="${name}"]`);

test("settings: loaded, saved, or the problem said", async () => {
  serve({ "GET /settings": { city: "Genève" }, "PUT /settings": refused });
  editor('data-settings="infos"', settingsFields.infos);
  startSettings();
  await until(() => area("city").value === "Genève");
  area("city").value = "Lyon";
  fire($("form"), "submit");
  assert.match(text("[data-status]"), /en cours/);
  await until(() => /Refusé/.test(text("[data-form-error]")));
  assert.equal(area("city").value, "Lyon");
  serve({ "PUT /settings": { city: "Lyon !" } });
  fire($("form"), "submit");
  await until(() => toasts("success").length === 1);
  assert.deepEqual([(last("PUT")?.body as { city: string }).city, area("city").value, text("[data-form-error]")], ["Lyon", "Lyon !", ""]);
  const before = calls.length;
  area("city").required = true;
  area("city").value = "";
  fire($("form"), "submit");
  assert.equal(calls.length, before);

  serve({ "GET /settings": refused });
  editor('data-settings="infos"', settingsFields.infos, "");
  startSettings();
  await until(() => /impossible de charger.*Refusé/.test(text("[data-form-error]")));
  fire($("form"), "submit");
  await until(() => toasts("success").length === 1);
});

test("settings: the manual's shortcuts lead to the right field", async () => {
  serve({ "GET /settings": { city: "Genève" } });
  const go = async (hash: string) => {
    goTo(`/admin/infos${hash}`);
    editor('data-settings="infos"', settingsFields.infos);
    document.body.insertAdjacentHTML("beforeend", '<button id="elsewhere"></button>');
    area("phone").id = "infos-phone";
    startSettings();
    await until(() => area("city").value === "Genève");
    return document.activeElement;
  };
  assert.equal(await go("#infos-phone"), area("phone"));
  assert.notEqual(await go("#elsewhere"), $("#elsewhere"));
});

const leave = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

test("texts: prefilled, only the changes are saved, leaving asks first", async () => {
  serve({ "GET /texts": { accueil: { fr: { ctaTitle: "Déjà changé" } } }, "PUT /texts/accueil": refused });
  editor('data-texts="accueil"', textFields("accueil"), '<button type="submit" disabled></button>');
  startTexts();
  // Not loaded yet: saving now would undo every change
  fire($("form"), "submit");
  await until(() => area("fr.ctaTitle").value === "Déjà changé");
  assert.equal(last("PUT"), undefined);
  assert.equal(area("en.ctaTitle").value, pageTexts.accueil.en.ctaTitle);
  assert.equal(leave(), false);
  area("en.ctaTitle").value = "New";
  fire(area("en.ctaTitle"), "input");
  assert.equal(leave(), true);
  fire($("form"), "submit");
  await until(() => /Refusé/.test(text("[data-form-error]")));
  assert.equal(leave(), true);
  serve({ "PUT /texts/accueil": ({ body }: Call) => body });
  fire($("form"), "submit");
  await until(() => toasts("success").length === 1);
  assert.deepEqual(last("PUT")?.body, { fr: { ctaTitle: "Déjà changé" }, en: { ctaTitle: "New" }, tr: {} });
  assert.equal(leave(), false);
  assert.equal(
    calls.some((call) => call.path === "/api/settings"),
    false,
  );
});

test("texts: « À propos » also holds the presentation of the settings", async () => {
  const about = { about: { title: "Mon histoire", text: "Texte", tags: [] } };
  serve({ "GET /texts": {}, "GET /settings": about, "PUT /settings": about, "PUT /texts/a-propos": {} });
  editor('data-texts="a-propos"', [...textFields("a-propos"), ...aboutFields]);
  startTexts();
  await until(() => area("about.title").value === "Mon histoire");
  fire($("form"), "submit");
  await until(() => toasts("success").length === 1);
  const put = calls.filter((call) => call.method === "PUT");
  assert.deepEqual(
    put.map((call) => call.path),
    ["/api/settings", "/api/texts/a-propos"],
  );
  assert.deepEqual(put[1]?.body, { fr: {}, en: {}, tr: {} });

  serve({ "GET /texts": refused });
  editor('data-texts="a-propos"', textFields("a-propos"), '<button type="submit" disabled></button>');
  startTexts();
  await until(() => /impossible de charger/.test(text("[data-form-error]")));
  assert.equal($<HTMLButtonElement>("[type=submit]").disabled, true);
});

// ---- Gallery and lists

const photos = JSON.stringify(
  [1, 2].map((i) => ({ src: `/depart-${i}.jpg`, alt: { fr: `Photo ${i}`, en: `Picture ${i}`, tr: `Foto ${i}` } })),
);
const gallery = (starters = `data-starters='${photos}'`) => {
  html(`<div ${starters} id="card" hidden><button data-starters-add></button><p data-starters-status></p></div>`);
  startGalleryStarters();
};

test("gallery: the starting photos are offered while it is empty", async (t) => {
  const { FormData } = globalThis;
  t.after(() => Object.assign(globalThis, { FormData }));
  Object.assign(globalThis, { FormData: NodeFormData });
  serve({ "GET /photos/admin": [{}] });
  gallery();
  $("#card").hidden = false;
  await until(() => $("#card").hidden);
  serve({
    "GET /photos/admin": [],
    "GET /depart-1.jpg": () => new Response("1"),
    "GET /depart-2.jpg": () => new Response("2"),
    "POST /uploads": refused,
  });
  gallery();
  await until(() => !$("#card").hidden);
  fire($("button"), "click");
  await until(() => /Refusé/.test(text("p")));
  assert.equal($<HTMLButtonElement>("button").disabled, false);
  serve({ "POST /uploads": { url: "/api/uploads/x.webp" }, "POST /photos": {} });
  fire($("button"), "click");
  await until(() => visited.includes("reload"));
  assert.equal(text("p"), "Envoi de la photo 2 sur 2…");
  const sent = calls.filter((call) => call.path === "/api/uploads").map((call) => ((call.body as FormData).get("file") as File).name);
  assert.deepEqual(sent, ["depart-1.jpg", "depart-1.jpg", "depart-2.jpg"]);
  assert.deepEqual(last("POST")?.body, {
    image: { url: "/api/uploads/x.webp", alt: "Photo 2" },
    i18n: { en: { alt: "Picture 2" }, tr: { alt: "Foto 2" } },
    visible: true,
  });
});

test("gallery: nothing to offer, or no answer", async () => {
  html("");
  startGalleryStarters();
  assert.equal(calls.length, 0);
  serve({ "GET /photos/admin": refused });
  gallery("data-starters='[]'");
  await pause();
  assert.equal($("#card").hidden, true);
});

// ---- Manual

test("manual: the search keeps what matches, accents ignored", () => {
  html(`<div data-doc><input id="doc-search" /><p data-doc-status></p><nav data-doc-toc></nav>
    <section data-doc-group id="one"><details data-doc-item id="a">Téléphone  et l’e-mail</details><details data-doc-item id="b">Photo</details></section>
    <section data-doc-group id="two"><details data-doc-fields><p data-doc-item id="c">Mon telephone</p></details></section>
    <section data-doc-group hidden><details data-doc-item id="d">Téléphone secret</details></section></div>`);
  startDocumentation();
  const search = (value: string) => {
    input("#doc-search").value = value;
    fire($("#doc-search"), "input");
    return [...document.querySelectorAll("[data-nomatch]")].map((el) => el.id || el.tagName);
  };
  const open = () => [...document.querySelectorAll("details")].map((el) => el.open);
  assert.deepEqual(search(" "), []);
  assert.deepEqual(search("TÉLÉPHONE"), ["NAV", "b"]);
  // The developer's part is hidden: not counted
  assert.equal(text("[data-doc-status]"), "2 résultats.");
  assert.deepEqual(open(), [true, false, true, true]);
  assert.deepEqual(search("telephone l'e-mail"), ["NAV", "b", "two", "DETAILS", "c", "SECTION", "d"]);
  assert.equal(text("[data-doc-status]"), "1 résultat.");
  search("zzz");
  assert.match(text("[data-doc-status]"), /Aucun résultat/);
  assert.deepEqual([search(""), text("[data-doc-status]"), open()], [[], "", [false, false, false, false]]);
  document.querySelector("#one")?.insertAdjacentHTML("beforeend", "<details data-doc-item>Prix</details>".repeat(5));
  startDocumentation();
  search("prix");
  assert.equal(document.querySelectorAll("#one details[open]").length, 0);
});

test("every list of the page is started", async () => {
  serve({ "GET /faqs/admin": [] });
  html(
    `<div data-collection="faqs"><p data-status></p><ol data-list></ol><dialog data-editor><h2 data-editor-title></h2><form data-form><div data-form-error></div></form></dialog></div>`,
  );
  startCollections();
  await until(() => document.querySelector(".admin-empty"));
});
