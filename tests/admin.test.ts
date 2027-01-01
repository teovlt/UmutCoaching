// The /admin scripts in a page: calls to the API, forms, messages, « ? » bubbles
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { $, choose, FakeUpload, fakeApi, fire, html, until, visited } from "./dom.ts";
import { adminIconSvg } from "../src/components/admin/icons.ts";
import { canManageRole, isDev, MIN_PASSWORD_LENGTH, roleLabels } from "../src/lib/admin/roles.ts";
import { collectionFields, type FieldDef } from "../src/lib/admin/schemas.ts";
import { adminSection, adminSections } from "../src/lib/admin/sections.ts";
import { ApiError, api, clearToken, currentUser, errorText, getToken, requireLogin, setToken, upload } from "../src/scripts/admin/api.ts";
import { clearError, confirmAction, showError, toast } from "../src/scripts/admin/feedback.ts";
import { fillForm, readForm, setupConditions, setupImages, setupVideos } from "../src/scripts/admin/form.ts";
import { setupTips } from "../src/scripts/admin/tips.ts";

beforeEach(() => {
  setToken("jeton");
  visited.length = 0;
  html("");
});
const spaces = (text: string | null) => (text ?? "").replace(/[\u00a0\u202f]/g, " ");

test("sections, roles and icons agree", () => {
  for (const section of adminSections) {
    assert.equal(adminSection(section.key), section);
    assert.match(adminIconSvg(section.icon), /^<svg class="admin-icon"|admin-icon/);
  }
  assert.match(adminIconSvg("trash", "big"), /big/);
  assert.deepEqual(
    adminSections.filter((s) => s.devOnly).map((s) => s.key),
    ["sauvegardes"],
  );
  assert.equal(isDev("dev"), true);
  assert.equal(canManageRole("dev", "dev"), true);
  assert.equal(canManageRole("admin", "dev"), false);
  assert.equal(canManageRole("admin", "admin"), true);
  assert.equal(Object.keys(roleLabels).length, 2);
});

test("the site and the API have the same account rules", async () => {
  const server = await import("../server/src/utils/roles.ts" as string);
  assert.equal(server.MIN_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH);
  for (const actor of ["admin", "dev", null])
    for (const target of ["admin", "dev"] as const) assert.equal(server.canManageRole(actor, target), canManageRole(actor, target));
});

test("requests carry the session; JSON goes and comes back", async () => {
  const calls = fakeApi(({ method }) => (method === "DELETE" ? new Response(null, { status: 204 }) : Response.json({ ok: 1 })));
  assert.deepEqual(await api("/x", { method: "PUT", json: { a: 1 } }), { ok: 1 });
  assert.deepEqual([calls[0]?.path, calls[0]?.body, calls[0]?.headers.get("Authorization")], ["/api/x", { a: 1 }, "Bearer jeton"]);
  assert.equal(await api("/x", { method: "DELETE" }), undefined);
  clearToken();
  await api("/x");
  assert.equal(calls[2]?.headers.has("Authorization"), false);
});

test("errors are said in plain French", async () => {
  const say = async (status: number, message?: string) => {
    fakeApi(() =>
      message === undefined ? new Response("<html>", { status, statusText: "Oops" }) : Response.json({ message }, { status }),
    );
    const error = await api("/x").catch((e: ApiError) => e);
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, status);
    return error.message;
  };
  assert.match(await say(503), /ne répond pas/);
  assert.match(await say(500, "x"), /Erreur du serveur/);
  assert.match(await say(413), /trop lourd/);
  assert.match(await say(429, "x"), /Trop de tentatives/);
  assert.match(await say(409, "Cette valeur existe déjà"), /déjà utilisée/);
  assert.equal(await say(409, "Un compte existe déjà."), "Un compte existe déjà.");
  assert.match(await say(400, "Faq validation failed: question: requise"), /question: requise$/);
  assert.match(await say(400), /400.*Oops/);
  fakeApi(() => {
    throw new Error("offline");
  });
  assert.match(errorText(await api("/x").catch((e) => e)), /ne répond pas/);
  assert.equal(errorText("x"), "Une erreur est survenue.");
});

test("an expired session goes back to the login page", async () => {
  fakeApi(() => new Response("{}", { status: 401 }));
  await assert.rejects(api("/x"), /Session expirée/);
  assert.equal(getToken(), null);
  assert.deepEqual(visited, ["/admin/connexion?next=%2Fadmin%2Ffaq"]);
  // At the login itself: wrong password, no redirection
  await assert.rejects(api("/auth/login"), /incorrect/);
  assert.equal(visited.length, 1);
  requireLogin();
  assert.equal(visited.length, 2);
  setToken("x");
  requireLogin();
  assert.equal(visited.length, 2);
});

test("a browser that refuses storage does not break the page", () => {
  const real = globalThis.localStorage;
  const refuse = () => {
    throw new Error("denied");
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: { getItem: refuse, setItem: refuse, removeItem: refuse },
    configurable: true,
    writable: true,
  });
  setToken("x");
  clearToken();
  assert.equal(getToken(), null);
  Object.defineProperty(globalThis, "localStorage", { value: real, configurable: true, writable: true });
});

test("the signed-in account is asked once", async () => {
  const calls = fakeApi(() => Response.json({ user: { username: "umut" } }));
  assert.equal((await currentUser()).username, "umut");
  await currentUser();
  assert.equal(calls.length, 1);
});

test("uploads: progress, then the answer or a clear error", async () => {
  const seen: (number | null)[] = [];
  const start = () => upload<{ url?: string }>("/uploads", new FormData(), (sent) => seen.push(sent));
  const good = start();
  assert.deepEqual([FakeUpload.last.path, FakeUpload.last.headers.Authorization], ["/api/uploads", "Bearer jeton"]);
  FakeUpload.last.progress({ lengthComputable: true, loaded: 1, total: 4 });
  FakeUpload.last.progress({ lengthComputable: false });
  FakeUpload.last.sent();
  FakeUpload.last.answer(201, '{"url":"/a"}');
  assert.equal((await good).url, "/a");
  assert.deepEqual(seen, [0.25, null]);
  const answer = async (status: number, text: string, statusText = "") => {
    const sending = start();
    FakeUpload.last.answer(status, text, statusText);
    return sending;
  };
  assert.deepEqual(await answer(200, ""), {});
  await assert.rejects(answer(400, '{"message":"Vidéo illisible"}'), /Vidéo illisible/);
  await assert.rejects(answer(413, "<html>"), /trop lourd/);
  await assert.rejects(answer(400, "{}", "Bad"), /Bad/);
  await assert.rejects(answer(0, ""), /ne répond pas/);
  const cut = start();
  FakeUpload.last.fail();
  await assert.rejects(cut, /ne répond pas/);
  await assert.rejects(answer(401, ""), /Session expirée/);
  assert.equal(visited.length, 1);
  await assert.rejects(answer(401, ""), /incorrect/);
  assert.equal("Authorization" in FakeUpload.last.headers, false);
});

const media = (kind: "image" | "video", name: string) => `<div data-${kind}="${name}">
  <${kind === "image" ? "img" : "video"} data-${kind}-preview class="hidden"></${kind === "image" ? "img" : "video"}><p data-${kind}-empty></p>
  <input type="file" data-${kind}-file /><button type="button" data-${kind}-remove></button><p data-${kind}-status></p>
  <div data-upload-progress class="hidden"><progress max="100"></progress><span data-upload-percent></span></div>
  ${(kind === "image" ? ["url", "alt"] : ["url", "poster", "width", "height", "audio"]).map((key) => `<input name="${name}.${key}" />`).join("")}</div>`;

const fields: FieldDef[] = [
  { kind: "text", name: "title", label: "" },
  { kind: "text", name: "i18n.en.title", label: "" },
  { kind: "number", name: "price", label: "" },
  { kind: "date", name: "date", label: "" },
  { kind: "checkbox", name: "visible", label: "" },
  { kind: "lines", name: "terms", label: "" },
  { kind: "rows", name: "metrics", label: "", keys: ["value", "unit"] },
  { kind: "image", name: "photo", label: "" },
  { kind: "video", name: "file", label: "" },
];
const form = () => {
  html(`<form><input name="title" /><input name="i18n.en.title" /><input name="price" /><input name="date" /><input type="checkbox" name="visible" />
    <textarea name="terms"></textarea><textarea name="metrics"></textarea>${media("image", "photo")}${media("video", "file")}<button type="submit"></button></form>`);
  return $<HTMLFormElement>("form");
};

test("a form gives back the document it was filled with", () => {
  const doc = {
    title: "Titre",
    i18n: { en: { title: "Title" } },
    price: 12.5,
    date: "2026-01-02",
    visible: true,
    terms: ["a", "b"],
    metrics: [{ value: "12", unit: "kg" }],
    photo: { url: "/a.webp", alt: "Alt" },
    file: { url: "/v.mp4", poster: "/v.webp", width: 720, height: 1280, audio: true },
  };
  const element = form();
  fillForm(element, fields, { ...doc, date: "2026-01-02T00:00:00.000Z" });
  assert.deepEqual(readForm(element, fields), doc);
  assert.equal($("[data-image-preview]").classList.contains("hidden"), false);
  assert.equal($("[data-video-empty]").classList.contains("hidden"), true);

  // Emptied: nothing is left from the document before
  fillForm(element, fields, {});
  assert.deepEqual(readForm(element, fields), {
    title: "",
    i18n: { en: { title: "" } },
    price: null,
    date: null,
    visible: false,
    terms: [],
    metrics: [],
    photo: { url: "", alt: "" },
    file: { url: "", poster: "", width: 0, height: 0, audio: false },
  });
  assert.equal($("[data-image-preview]").hasAttribute("src"), false);
  assert.equal($("[data-video-preview]").hasAttribute("src"), false);
});

test("what is typed is tidied", () => {
  const element = form();
  fillForm(element, fields, { title: null, metrics: [null, { value: "1" }], i18n: "x" });
  assert.equal(($("[name=metrics]") as HTMLTextAreaElement).value, " | \n1 | ");
  ($("[name=title]") as HTMLInputElement).value = "  A ";
  ($("[name=price]") as HTMLInputElement).value = "12,5";
  ($("[name=terms]") as HTMLTextAreaElement).value = " a \n\n b";
  ($("[name=metrics]") as HTMLTextAreaElement).value = "12|kg\n5\n";
  const doc = readForm(element, fields);
  assert.deepEqual(
    [doc.title, doc.price, doc.terms, doc.metrics],
    [
      "A",
      12.5,
      ["a", "b"],
      [
        { value: "12", unit: "kg" },
        { value: "5", unit: "" },
      ],
    ],
  );
});

test("a form without some of the fields still works", () => {
  html("<form><div data-image='photo'></div><div data-video='file'></div></form>");
  const element = $<HTMLFormElement>("form");
  fillForm(element, fields, { photo: { url: "/a" }, file: { url: "/v" } });
  assert.deepEqual(readForm(element, fields), {
    photo: { url: "", alt: "" },
    file: { url: "", poster: "", width: 0, height: 0, audio: false },
  });
  setupImages(element);
  setupVideos(element);
  html("<form></form>");
  fillForm($<HTMLFormElement>("form"), fields, {});
});

test("fields that depend on a choice: hidden, not required, and not kept", () => {
  const showIf = { name: "mode", value: "pair" };
  const list: FieldDef[] = [
    { kind: "select", name: "mode", label: "", options: [] },
    { kind: "image", name: "before", label: "", showIf },
    { kind: "checkbox", name: "agreed", label: "", showIf },
    { kind: "text", name: "note", label: "", showIf },
  ];
  const box = (code: string) => `<div data-show-if="mode" data-show-value="pair">${code}</div>`;
  html(`<form><select name="mode"><option value="photo"></option><option value="pair"></option></select><input name="other" />
    ${box(media("image", "before"))}${box('<input type="checkbox" name="agreed" required />')}${box('<input name="note" />')}</form>`);
  const element = $<HTMLFormElement>("form");
  setupConditions(element);
  const doc = { mode: "pair", before: { url: "/a.webp", alt: "A" }, agreed: true, note: "x" };
  fillForm(element, list, doc);
  const hidden = () => [...document.querySelectorAll<HTMLElement>("[data-show-if]")].map((el) => el.hidden);
  assert.deepEqual([hidden(), $<HTMLInputElement>("[name=agreed]").disabled], [[false, false, false], false]);
  assert.deepEqual(readForm(element, list), doc);

  $<HTMLSelectElement>("[name=mode]").value = "photo";
  fire($("[name=other]"), "change");
  assert.deepEqual(hidden(), [false, false, false]);
  fire($("[name=mode]"), "change");
  assert.deepEqual([hidden(), $<HTMLInputElement>("[name=agreed]").disabled], [[true, true, true], true]);
  assert.deepEqual(readForm(element, list), { mode: "photo", before: { url: "", alt: "" }, agreed: false, note: null });
  // Saved before the choice existed: the first one
  fillForm(element, list, {});
  assert.equal($<HTMLSelectElement>("[name=mode]").value, "photo");
});

const cropFields: FieldDef[] = [
  { kind: "image", name: "before", label: "", crop: {} },
  { kind: "image", name: "after", label: "", crop: { pairWith: "before" } },
];
const cropForm = () => {
  const photo = (name: string, pair = "") =>
    `<div data-image="${name}"><input name="${name}.url" /><input name="${name}.alt" /><input type="file" data-image-file />
    <div data-crop-frame><img data-image-preview data-crop-img="${name}" /></div><button type="button" data-image-remove></button>
    <div data-crop>${["zoom", "x", "y"].map((key) => `<input name="${name}.${key}" />`).join("")}<button type="button" data-crop-reset></button></div>${pair}</div>`;
  const pair = '<div data-crop-pair="before"><img data-crop-img="before" /><img data-crop-img="after" /></div>';
  html(`<form>${photo("before")}${photo("after", pair)}</form>`);
  const element = $<HTMLFormElement>("form");
  setupImages(element);
  return element;
};
const pairOf = (crop = {}) => ({
  before: { url: "/b.webp", alt: "", zoom: 2, x: 50, y: 50, ...crop },
  after: { url: "/a.webp", alt: "", zoom: 1, x: 50, y: 25 },
});

test("framing of a before / after: previews, reset, new photo", async () => {
  const element = cropForm();
  const doc = pairOf();
  fillForm(element, cropFields, doc);
  assert.deepEqual(readForm(element, cropFields), doc);
  const joint = $<HTMLImageElement>("[data-crop-pair] [data-crop-img=before]");
  assert.deepEqual([joint.getAttribute("src"), joint.style.transform, $("[data-crop-pair]").hidden], ["/b.webp", "scale(2)", false]);

  const zoom = $<HTMLInputElement>("[name='before.zoom']");
  zoom.value = "1.5";
  fire(zoom, "input");
  assert.equal(joint.style.transform, "scale(1.5)");
  fire($("[data-image=before] [data-crop-reset]"), "click");
  assert.deepEqual(readForm(element, cropFields).before, { ...doc.before, zoom: 1, x: 50, y: 25 });

  // Another photo starts from the default framing
  zoom.value = "3";
  choose($("[data-image=before] [data-image-file]"), { size: 1 });
  FakeUpload.last.answer(201, '{"url":"/new.webp"}');
  await until(() => joint.getAttribute("src") === "/new.webp");
  assert.equal(zoom.value, "1");

  fire($("[data-image=before] [data-image-remove]"), "click");
  assert.deepEqual(
    [joint.hasAttribute("src"), $("[data-image=before] [data-crop]").hidden, $("[data-crop-pair]").hidden],
    [false, true, true],
  );
  fillForm(element, cropFields, { before: doc.before });
  assert.equal($("[data-crop-pair]").hidden, true);
});

test("framing with the mouse: the photo follows it, a finger scrolls the page", () => {
  const element = cropForm();
  const frame = $("[data-image=before] [data-crop-frame]");
  Object.defineProperties(frame, { clientWidth: { value: 200 }, clientHeight: { value: 200 } });
  frame.setPointerCapture = () => {};
  const img = $("[data-image=before] [data-image-preview]");
  const size = (width: number, height: number) =>
    Object.defineProperties(img, {
      naturalWidth: { value: width, configurable: true },
      naturalHeight: { value: height, configurable: true },
    });
  const at = () => ["x", "y"].map((key) => $<HTMLInputElement>(`[name='before.${key}']`).value);
  const drag = (start: object = {}) => {
    fire(frame, "pointerdown", { pointerType: "mouse", button: 0, clientX: 100, clientY: 100, pointerId: 1, ...start });
    fire(frame, "pointermove", { clientX: 60, clientY: 120 });
    fire(frame, "pointerup");
    // Released: the photo stays there
    fire(frame, "pointermove", { clientX: 0, clientY: 0 });
    return at();
  };
  // Nothing to move without a photo, or before it is loaded
  size(0, 0);
  fillForm(element, cropFields, pairOf());
  assert.deepEqual(drag(), ["50", "50"]);
  size(300, 400);
  assert.deepEqual(drag({ pointerType: "touch" }), ["50", "50"]);
  assert.deepEqual(drag({ button: 2 }), ["50", "50"]);
  // Zoom 2: 200 px of room across, 333 px down
  assert.deepEqual(drag(), ["70", "44"]);
  // Zoom 1: the width fits exactly, only the height moves
  fillForm(element, cropFields, pairOf({ zoom: 1 }));
  assert.deepEqual(drag(), ["50", "20"]);
  fillForm(element, cropFields, {});
  assert.deepEqual(drag(), ["50", "25"]);
});

test("a photo: chosen, sent, removed", async () => {
  const element = form();
  setupImages(element);
  const file = $("[data-image-file]");
  const status = () => $("[data-image-status]").textContent;
  choose(file, undefined);
  assert.equal(status(), "");
  choose(file, { size: 10 });
  assert.match(status(), /Envoi/);
  FakeUpload.last.progress({ lengthComputable: true, loaded: 1, total: 2 });
  assert.equal(spaces($("[data-image] [data-upload-percent]").textContent), "50 %");
  FakeUpload.last.sent();
  assert.match(status(), /préparation/);
  assert.equal($("[data-image] progress").hasAttribute("value"), false);
  FakeUpload.last.answer(201, '{"url":"/a.webp"}');
  await until(() => /prête/.test(status()));
  assert.equal(($("[name='photo.url']") as HTMLInputElement).value, "/a.webp");
  await until(() => $("[data-image] [data-upload-progress]").classList.contains("hidden"));

  choose(file, { size: 10 });
  FakeUpload.last.answer(400, '{"message":"Image illisible, réessayez"}');
  await until(() => /Oups.*illisible/.test(status()));
  assert.equal(($("[name='photo.url']") as HTMLInputElement).value, "/a.webp");
  fire($("[data-image-remove]"), "click");
  assert.equal(($("[name='photo.url']") as HTMLInputElement).value, "");
  assert.match(status(), /retirée/);
});

test("a video: too heavy, sent, failed, removed; no saving meanwhile", async () => {
  const element = form();
  setupVideos(element);
  const file = $("[data-video-file]");
  const submit = $<HTMLButtonElement>("button[type=submit]");
  const status = () => $("[data-video-status]").textContent;
  choose(file, undefined);
  const before = FakeUpload.all.length;
  choose(file, { size: 301 * 1024 * 1024 });
  assert.match(status(), /trop lourde/);
  assert.equal(FakeUpload.all.length, before);
  choose(file, { size: 2.5 * 1024 * 1024 });
  assert.match(status(), /3 Mo/);
  assert.equal(submit.disabled, true);
  FakeUpload.last.progress({ lengthComputable: true, loaded: 1, total: 2 });
  FakeUpload.last.sent();
  assert.match(status(), /compression/);
  FakeUpload.last.answer(201, '{"url":"/v.mp4","poster":"/v.webp","width":720,"height":1280,"audio":false}');
  await until(() => !submit.disabled);
  assert.match(status(), /prête/);
  assert.equal(($("[name='file.width']") as HTMLInputElement).value, "720");
  choose(file, { size: 1 });
  FakeUpload.last.fail();
  await until(() => /Oups/.test(status()));
  await until(() => !submit.disabled);
  fire($("[data-video-remove]"), "click");
  assert.equal(($("[name='file.url']") as HTMLInputElement).value, "");
});

test("upload fields without status, progress details nor submit button", async () => {
  html(`<form><div data-image="photo"><input name="photo.url" /><input type="file" data-image-file /></div>
    <div data-video="file"><input type="file" data-video-file /><div data-upload-progress><progress></progress></div></div></form>`);
  const element = $<HTMLFormElement>("form");
  setupImages(element);
  setupVideos(element);
  choose($("[data-image-file]"), { size: 1 });
  FakeUpload.last.answer(201, '{"url":"/a.webp"}');
  await until(() => ($("[name='photo.url']") as HTMLInputElement).value === "/a.webp");
  choose($("[data-video-file]"), { size: 1 });
  FakeUpload.last.sent();
  FakeUpload.last.answer(201, "{}");
  await until(() => $("[data-upload-progress]").classList.contains("hidden"));
});

const controls = (field: FieldDef) => {
  if (field.kind === "image" || field.kind === "video") return media(field.kind, field.name);
  if (field.kind === "checkbox") return `<input type="checkbox" name="${field.name}" />`;
  if (field.kind === "select")
    return `<select name="${field.name}">${field.options.map(({ value }) => `<option value="${value}"></option>`).join("")}</select>`;
  return `<textarea name="${field.name}"></textarea>`;
};

test("every admin form can be filled and read", () => {
  for (const list of Object.values(collectionFields)) {
    html(`<form>${list.map(controls).join("")}</form>`);
    const element = $<HTMLFormElement>("form");
    fillForm(element, list, {});
    const doc = readForm(element, list);
    // Every field is read, under the first part of its name
    assert.deepEqual(new Set(Object.keys(doc)), new Set(list.map((field) => field.name.split(".")[0])));
    assert.equal(new Set(list.map((field) => field.name)).size, list.length);
  }
});

test("messages: successes leave, errors stay until closed, text is never HTML", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  window.setTimeout = globalThis.setTimeout as never;
  toast("success", "<b>Fait</b>");
  toast("error", "Raté");
  const [good, bad] = [...document.querySelectorAll<HTMLElement>(".admin-toast")] as [HTMLElement, HTMLElement];
  assert.equal(document.querySelectorAll("[data-toasts]").length, 1);
  assert.equal(good.querySelector("p")?.textContent, "<b>Fait</b>");
  assert.equal(good.querySelector("b"), null);
  assert.deepEqual([good.getAttribute("role"), bad.getAttribute("role")], [null, "alert"]);
  t.mock.timers.tick(6000);
  assert.deepEqual([good.isConnected, bad.isConnected], [false, true]);
  fire($("button", bad), "click");
  assert.equal(bad.isConnected, false);

  const box = document.createElement("div");
  showError(box, "<i>x</i>");
  assert.match(box.textContent, /Oups.*<i>x<\/i>/);
  clearError(box);
  assert.equal(box.childNodes.length, 0);
});

test("deleting asks first: only the red button says yes", async () => {
  const ask = (cancel?: string) =>
    confirmAction({ title: "Supprimer ?", text: "Pour de bon", confirm: "Oui", ...(cancel ? { cancel } : {}) });
  const button = (kind: string) => $(`dialog .admin-btn--${kind}`);
  let answer = ask();
  assert.equal(button("secondary").textContent, "Non, garder");
  assert.equal(document.activeElement, button("secondary"));
  fire(button("secondary"), "click");
  assert.equal(await answer, false);
  answer = ask("Annuler");
  assert.equal(button("secondary").textContent, "Annuler");
  fire(button("danger"), "click");
  assert.equal(await answer, true);
  answer = ask();
  $<HTMLDialogElement>("dialog").close(); // Escape
  assert.equal(await answer, false);
  assert.equal(document.querySelector("dialog"), null);
});

test("« ? » bubbles: pinned by a click, hidden by Escape or a click elsewhere", async () => {
  html(
    `<div data-tip id="a"><button class="admin-tip__btn">?</button><i></i></div><div data-tip id="b"><button class="admin-tip__btn">?</button></div><button class="admin-tip__btn" id="alone"></button><p></p>`,
  );
  setupTips();
  const [a, b] = [$("#a"), $("#b")];
  const open = (tip: HTMLElement) => tip.hasAttribute("data-open");
  const escape = () => fire(document.body, "keydown", { key: "Escape" });

  assert.equal(fire($("button", a), "click").defaultPrevented, true);
  assert.equal(open(a), true);
  fire($("i", a), "click");
  assert.equal(open(a), true);
  fire($("button", b), "click");
  assert.deepEqual([open(a), open(b)], [false, true]);
  fire($("button", b), "click");
  assert.deepEqual([open(b), b.hasAttribute("data-dismissed")], [false, true]);
  fire($("button", b), "click");
  fire($("p"), "click");
  assert.equal(open(b), false);
  fire($("#alone"), "click");

  // Escape only counts when a bubble was showing
  assert.equal(escape().defaultPrevented, false);
  fire($("button", a), "click");
  assert.equal(fire(document.body, "keydown", { key: "a" }).defaultPrevented, false);
  assert.equal(escape().defaultPrevented, true);
  assert.equal(open(a), false);
  // Shown by the pointer or the keyboard only, or already dismissed
  mock.method(b, "matches", (selector: string) => selector === ":hover");
  assert.equal(escape().defaultPrevented, true);
  assert.equal(escape().defaultPrevented, false);

  // Still under the pointer: stays dismissed. Once left: may show again
  fire($("button", b), "mouseout");
  assert.equal(b.hasAttribute("data-dismissed"), true);
  mock.method(b, "matches", (selector: string) => selector === ":focus-within");
  fire($("button", b), "mouseout");
  assert.equal(b.hasAttribute("data-dismissed"), false);
  fire($("p"), "mouseout");

  fire($("button", a), "click");
  $("button", a).focus();
  fire($("p"), "focusout");
  fire($("button", a), "focusout");
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(open(a), true);
  $("button", a).blur();
  fire($("button", a), "focusout");
  await until(() => !open(a));
});
