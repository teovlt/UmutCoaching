// The screens that ask who is signed in, when the API does not answer. Alone
// in its file: that question is asked once per page
import assert from "node:assert/strict";
import { test } from "node:test";
import { $, fakeApi, html, until } from "./dom.ts";
import { startAccounts } from "../src/scripts/admin/accounts.ts";
import { setToken } from "../src/scripts/admin/api.ts";
import { startBackups } from "../src/scripts/admin/backups.ts";
import { startHome } from "../src/scripts/admin/home.ts";
import { startAdminLayout } from "../src/scripts/admin/layout.ts";

test("nothing breaks, and the technical screens stay hidden", async () => {
  setToken("jeton");
  fakeApi(() => {
    throw new Error("offline");
  });
  html(`<nav data-sidebar><a data-dev-only hidden></a></nav><h1>Bonjour<span data-greet-name></span></h1><ul data-ready-list></ul>
    <p data-status></p><ul data-accounts></ul><form data-me-form></form><form data-password-form></form><form data-create-form></form>
    <div data-denied hidden></div><div data-screen hidden></div><form data-settings><div data-error></div></form><input id="backup-recipients" /><button data-run></button><button data-download></button>
    <table><tbody data-history></tbody></table>`);
  startAdminLayout();
  startHome();
  startAccounts();
  startBackups();
  await until(() => document.querySelectorAll(".admin-toast--error").length === 2);
  await until(() => /ne répond pas/.test($("[data-ready-list]").textContent));
  assert.deepEqual([$("[data-dev-only]").hidden, $("[data-screen]").hidden, $("h1").textContent], [true, true, "Bonjour"]);
});
