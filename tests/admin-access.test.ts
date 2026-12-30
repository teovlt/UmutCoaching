// Getting into /admin: login, forgotten password, new password
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { $, fakeApi, fire, goTo, html, until, visited } from "./dom.ts";
import { clearToken, getToken, setToken } from "../src/scripts/admin/api.ts";
import { startForgotPassword } from "../src/scripts/admin/forgotPassword.ts";
import { startLogin } from "../src/scripts/admin/login.ts";
import { startResetPassword } from "../src/scripts/admin/resetPassword.ts";

const PASSWORD = "un mot de passe long";
beforeEach(() => {
  clearToken();
  visited.length = 0;
});
const field = (name: string) => $<HTMLInputElement>(`[name=${name}]`);
const error = () => $("[data-error]").textContent;
const send = () => fire($("form"), "submit");
const submit = (kind: boolean) => (kind ? '<button type="submit"></button>' : "");

const login = (address: string, { button = true, banner = true } = {}) => {
  goTo(address);
  html(
    `${banner ? "<p data-reset-done hidden></p>" : ""}<form data-login><input name="identifier" required /><input name="password" required /><div data-error></div>${submit(button)}</form>`,
  );
  startLogin();
};
const fillLogin = () => {
  field("identifier").value = "umut";
  field("password").value = PASSWORD;
};

test("login: opens the session and goes to the wanted page", async () => {
  const calls = fakeApi(() => Response.json({ token: "nouveau" }));
  login("/admin/connexion?next=%2Fadmin%2Ftextes%2Fa-propos");
  send();
  assert.equal(calls.length, 0);
  fillLogin();
  send();
  assert.equal($<HTMLButtonElement>("button").disabled, true);
  await until(() => visited.length === 1);
  assert.deepEqual([visited[0], getToken()], ["/admin/textes/a-propos", "nouveau"]);
  assert.deepEqual(calls[0]?.body, { identifier: "umut", password: PASSWORD });
  await until(() => !$<HTMLButtonElement>("button").disabled);
});

test("login: a link can never lead out of /admin", () => {
  setToken("x");
  for (const [next, to] of [
    ["/admin/photos/galerie", "/admin/photos/galerie"],
    ["/admin", "/admin"],
    ["https://evil.test", "/admin"],
    ["//evil.test", "/admin"],
    ["/admin//evil.test", "/admin"],
    ["/admin/../x", "/admin"],
    ["/adminx", "/admin"],
    ["/admin/connexion", "/admin"],
    ["/admin/connexion/", "/admin"],
  ] as const) {
    visited.length = 0;
    login(`/admin/connexion?next=${encodeURIComponent(next)}`);
    assert.deepEqual(visited, [to], next);
  }
  visited.length = 0;
  login("/admin/connexion");
  assert.deepEqual(visited, ["/admin"]);
});

test("login: a refusal is explained; the new password is confirmed", async () => {
  fakeApi(() => Response.json({ message: "Invalid credentials" }, { status: 401 }));
  login("/admin/connexion?reset=1", { button: false });
  assert.equal($("[data-reset-done]").hidden, false);
  fillLogin();
  send();
  await until(() => /incorrect/.test(error()));
  assert.equal(getToken(), null);
  login("/admin/connexion?reset=1", { banner: false });
});

const forgot = (button = true) => {
  html(`<form data-forgot><input name="email" required /><div data-error></div>${submit(button)}</form><p data-sent hidden></p>`);
  startForgotPassword();
};

test("forgotten password: the confirmation replaces the form", async () => {
  const calls = fakeApi(() => Response.json({ ok: true }));
  forgot();
  send();
  assert.equal(calls.length, 0);
  field("email").value = "umut@example.test";
  send();
  await until(() => $("form").hidden);
  assert.deepEqual(calls[0]?.body, { email: "umut@example.test" });
  assert.deepEqual([$("[data-sent]").hidden, document.activeElement], [false, $("[data-sent]")]);
  fakeApi(() => new Response("{}", { status: 429 }));
  forgot(false);
  field("email").value = "umut@example.test";
  send();
  await until(() => /Trop de tentatives/.test(error()));
  assert.equal($("form").hidden, false);
});

const reset = (address: string, { button = true, input = true } = {}) => {
  goTo(address);
  html(`<form data-reset>${input ? '<input name="password" required />' : ""}<div data-error></div>${submit(button)}</form>`);
  startResetPassword();
};

test("new password: the link's secret leaves the address bar, then signs in again", async () => {
  const calls = fakeApi(() => Response.json({ ok: true }));
  setToken("ancien");
  reset("/admin/nouveau-mot-de-passe?token=secret");
  assert.equal(location.search, "");
  assert.equal(error(), "");
  send();
  field("password").value = "court";
  send();
  assert.match(error(), /au moins 12/);
  assert.equal(calls.length, 0);
  field("password").value = PASSWORD;
  send();
  await until(() => visited.length === 1);
  assert.deepEqual(calls[0]?.body, { token: "secret", password: PASSWORD });
  assert.deepEqual([visited[0], getToken()], ["/admin/connexion?reset=1", null]);
});

test("new password: incomplete or expired link", async () => {
  fakeApi(() => Response.json({ message: "Ce lien a expiré" }, { status: 400 }));
  reset("/admin/nouveau-mot-de-passe", { button: false });
  assert.match(error(), /pas complet/);
  field("password").value = PASSWORD;
  send();
  await until(() => /expiré/.test(error()));
  reset("/admin/nouveau-mot-de-passe?token=x", { input: false });
  send();
  assert.match(error(), /au moins 12/);
});
