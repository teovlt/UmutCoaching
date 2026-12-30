// The lists of /admin (services, FAQ, reviews, videos, photos): show, add,
// edit, hide, reorder, delete
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { $, type Call, fakeApi, fire, goTo, html, until } from "./dom.ts";
import type { CollectionKey } from "../src/lib/admin/schemas.ts";
import { setToken } from "../src/scripts/admin/api.ts";
import { mountCollection } from "../src/scripts/admin/collection.ts";

type Item = Record<string, unknown> & { id: string };
let items: Item[] = [];
let calls: Call[] = [];
let broken = false;
let made = 0;

const spaces = (text: string | null | undefined) => (text ?? "").replace(/[\u00a0\u202f]/g, " ");
const api = ({ method, path, body }: Call) => {
  if (broken) return Response.json({ message: "Champ refusé" }, { status: 400 });
  const id = path.split("/")[3] as string;
  if (method === "GET") return Response.json(items);
  if (method === "DELETE") return new Response(null, { status: 204 });
  if (method === "POST") return Response.json({ id: `new${++made}`, ...(body as object) }, { status: 201 });
  if (id === "reorder") return Response.json((body as { ids: string[] }).ids.map((wanted) => items.find((item) => item.id === wanted)));
  return Response.json({ ...items.find((item) => item.id === id), ...(body as object) });
};

const mount = async (key: CollectionKey, list: Item[], { data = 'data-item-name="une question"', submit = true, add = true } = {}) => {
  items = list;
  html(`<div id="root" data-collection="${key}" ${data}>${add ? "<button data-add></button>" : ""}<p data-status></p><ol data-list></ol>
    <dialog data-editor><h2 data-editor-title></h2><form data-form><div data-form-error></div>
      <input name="title" /><input name="slug" /><input name="question" /><input name="answer" /><input type="checkbox" name="visible" />
      ${submit ? '<button type="submit"></button>' : ""}<button type="button" data-close></button></form></dialog></div>`);
  mountCollection($("#root"));
  await until(() => document.querySelector("[data-list] li") || document.querySelector(".admin-toast--error"));
};
const rows = () => [...document.querySelectorAll<HTMLElement>("[data-list] li")];
const titles = () =>
  document
    .querySelectorAll(".admin-row__title")
    .values()
    .map((title) => title.textContent)
    .toArray();
const chips = (row = 0) => [...(rows()[row]?.querySelectorAll(".admin-chip") ?? [])].map((chip) => spaces(chip.textContent));
const press = (id: string, action: string) => fire($(`[data-id="${id}"] [data-action="${action}"]`), "click");
const focused = () => {
  const button = document.activeElement as HTMLElement;
  return `${button.closest<HTMLElement>("li")?.dataset.id} ${button.dataset.action}`;
};
const toasts = (kind = "success") => document.querySelectorAll(`.admin-toast--${kind}`).length;
const field = (name: string) => $<HTMLInputElement>(`[name=${name}]`);
const answer = async (kind: "danger" | "secondary") => {
  await until(() => document.querySelector(".admin-dialog--small"));
  fire($(`.admin-dialog--small .admin-btn--${kind}`), "click");
};
const faqs = () => ["a", "b", "c"].map((id) => ({ id, question: `Q${id}`, answer: "R", pages: ["accueil"], visible: true }));

beforeEach(() => {
  setToken("jeton");
  broken = false;
  calls = fakeApi(api);
});

test("each kind of content says what matters about it", async () => {
  await mount("programmes", [
    { id: "1", title: "Un", format: "salle", duration: "60 min", priceFrom: 90, currency: "EUR", priceUnit: "/ séance", featured: true },
    { id: "2", title: "Deux", format: "autre", priceFrom: 50, currency: "CHF", visible: false },
    { id: "3", title: "Trois", format: "hybride", priceLabel: "sur devis" },
    { id: "4", title: "Quatre", format: "en-ligne", priceFrom: null },
  ]);
  assert.deepEqual(chips(0), ["En ligne", "en salle", "60 min", "dès 90 € / séance", "recommandé"]);
  assert.deepEqual(chips(1), ["Masqué du site", "dès 50 CHF"]);
  assert.deepEqual(chips(2), ["En ligne", "salle + en ligne", "sur devis"]);
  assert.deepEqual(chips(3), ["En ligne", "en ligne", "sans prix affiché"]);
  assert.equal($("[data-status]").textContent, "4 au total, dont 3 affichés sur le site.");

  await mount("faqs", [
    { id: "1", question: "<b>Q</b>", pages: ["accueil", "tarifs"] },
    { id: "2", question: "R" },
  ]);
  assert.equal(titles()[0], "<b>Q</b>");
  assert.equal(chips(0)[1], "pages : accueil, tarifs");
  assert.equal(chips(1)[1], "pages : aucune");

  await mount("temoignages", [
    { id: "1", name: "Léa", hero: true, rating: 4, context: "3 mois", consentDate: "2026-01-02T12:00:00Z" },
    { id: "2", name: "Tom" },
  ]);
  assert.deepEqual(chips(0).slice(1), ["en haut de l’accueil", "★★★★ 4/5", "3 mois", "accord du 02/01/2026"]);
  assert.equal(chips(1).length, 1);

  await mount("videos", [
    { id: "1", title: "V", file: { url: "/v.mp4" }, link: "https://x" },
    { id: "2", title: "W" },
  ]);
  assert.deepEqual(chips(0).slice(1), ["vidéo prête", "lien Instagram / TikTok"]);
  assert.deepEqual(chips(1).slice(1), ["pas encore de fichier vidéo"]);

  await mount("photos", [{ id: "1", image: { url: "/a.webp", alt: "Salle" } }, { id: "2" }]);
  assert.equal($("img", rows()[0]).getAttribute("src"), "/a.webp");
  assert.deepEqual([titles()[1], chips(1).slice(1)], ["Photo sans description", ["pas encore de fichier", "ajoutez une description"]]);
});

test("an empty list says how to start", async () => {
  await mount("faqs", []);
  assert.match(spaces(rows()[0]?.textContent), /« Ajouter une question »/);
  assert.equal($("[data-status]").textContent, "Rien pour l’instant.");
  await mount("faqs", [], { data: 'data-empty="Aucune question"' });
  assert.equal(rows()[0]?.textContent, "Aucune question");
  await mount("faqs", [], { data: "" });
  assert.match(spaces(rows()[0]?.textContent), /un élément/);
});

test("a list that cannot be loaded says so", async () => {
  broken = true;
  await mount("faqs", []);
  assert.match(spaces($(".admin-toast--error").textContent), /pas pu être chargée : Champ refusé/);
  assert.equal(rows().length, 0);
});

test("reordering keeps the keyboard on the moved row", async () => {
  await mount("faqs", faqs());
  assert.equal($<HTMLButtonElement>("[data-id=a] [data-action=up]").disabled, true);
  press("b", "down");
  await until(() => titles().join() === "Qa,Qc,Qb");
  assert.deepEqual(calls.at(-1)?.body, { ids: ["a", "c", "b"] });
  // « Descendre » is now disabled on the last row
  assert.equal(focused(), "b edit");
  press("c", "up");
  await until(() => titles().join() === "Qc,Qa,Qb");
  broken = true;
  press("a", "down");
  await until(() => toasts("error") === 1);
});

test("hiding and showing again", async () => {
  await mount("faqs", faqs());
  press("a", "toggle");
  await until(() => chips(0)[0] === "Masqué du site");
  assert.deepEqual(calls.at(-1)?.body, { visible: false });
  assert.equal(focused(), "a toggle");
  assert.match(spaces($("[data-status]").textContent), /dont 2 affichés/);
  press("a", "toggle");
  await until(() => chips(0)[0] === "En ligne");
  broken = true;
  press("a", "toggle");
  await until(() => toasts("error") === 1);
  assert.equal(chips(0)[0], "En ligne");
});

test("deleting asks first, then moves to the neighbour", async () => {
  await mount("faqs", faqs());
  press("c", "remove");
  await answer("secondary");
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(rows().length, 3);
  press("c", "remove");
  await answer("danger");
  await until(() => rows().length === 2);
  assert.equal(focused(), "b edit");
  broken = true;
  press("a", "remove");
  await answer("danger");
  await until(() => toasts("error") === 1);
  assert.equal(rows().length, 2);
  broken = false;
  press("a", "remove");
  await answer("danger");
  await until(() => rows().length === 1);
  press("b", "remove");
  await answer("danger");
  await until(() => document.querySelector(".admin-empty"));
  assert.equal(document.activeElement, $("[data-add]"));

  // On a screen without « Ajouter »
  await mount("faqs", faqs().slice(0, 1), { add: false });
  press("a", "remove");
  await answer("danger");
  await until(() => document.querySelector(".admin-empty"));
});

test("a review shows its photo, or before and after", async () => {
  const image = (url: string) => ({ url, alt: "" });
  await mount("temoignages", [
    { id: "1", name: "Léa", photo: image("/a.webp") },
    { id: "2", name: "Tom", photoMode: "avant-apres", before: image("/b.webp"), after: image("/c.webp") },
    { id: "3", name: "Zoé", photoMode: "avant-apres", before: image("/b.webp"), after: image("") },
  ]);
  const thumbs = (row: number) => [...(rows()[row]?.querySelectorAll(".admin-row__thumb img") ?? [])].map((img) => img.getAttribute("src"));
  assert.deepEqual([thumbs(0), thumbs(1), thumbs(2)], [["/a.webp"], ["/b.webp", "/c.webp"], []]);
  assert.deepEqual([chips(1), chips(2)], [["En ligne", "photos avant / après"], ["En ligne"]]);
});

test("the manual's « Ajouter » shortcut opens the empty form, once", async () => {
  goTo("/admin/faq?a=1#ajouter");
  await mount("faqs", faqs(), { add: false });
  assert.equal(location.hash, "#ajouter");
  await mount("faqs", faqs());
  assert.deepEqual([$<HTMLDialogElement>("[data-editor]").open, location.search, location.hash], [true, "?a=1", ""]);
});

test("adding and editing in the window", async () => {
  await mount("faqs", faqs());
  const dialog = $<HTMLDialogElement>("[data-editor]");
  const add = $("[data-add]");
  fire(add, "click");
  assert.deepEqual([dialog.open, $("[data-editor-title]").textContent, field("visible").checked], [true, "Ajouter une question", true]);
  // Closed without saving: back to the button that opened it
  fire($("[data-close]"), "click");
  assert.deepEqual([dialog.open, document.activeElement], [false, add]);

  fire(add, "click");
  field("question").value = " Nouvelle ? ";
  fire($("form"), "submit");
  await until(() => rows().length === 4);
  assert.deepEqual([calls.at(-1)?.method, (calls.at(-1)?.body as Item).question, dialog.open], ["POST", "Nouvelle ?", false]);
  assert.match(focused(), /^new\d+ edit$/);

  press("a", "edit");
  assert.deepEqual([$("[data-editor-title]").textContent, field("question").value], ["Modifier Qa", "Qa"]);
  field("question").value = "Qz";
  broken = true;
  fire($("form"), "submit");
  await until(() => /Champ refusé/.test($("[data-form-error]").textContent));
  await until(() => !$<HTMLButtonElement>("[type=submit]").disabled);
  assert.equal(dialog.open, true);
  broken = false;
  fire($("form"), "submit");
  await until(() => titles()[0] === "Qz");
  assert.deepEqual([calls.at(-1)?.method, calls.at(-1)?.path, $("[data-form-error]").textContent], ["PUT", "/api/faqs/a", ""]);
});

test("an incomplete form is not sent", async () => {
  await mount("faqs", faqs());
  fire($("[data-add]"), "click");
  field("question").required = true;
  field("question").value = "";
  const before = calls.length;
  fire($("form"), "submit");
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(calls.length, before);
});

test("a service's address is written for Umut", async () => {
  await mount("programmes", [], { submit: false });
  for (const [title, slug, expected] of [
    ["Coaching Pré-natal & Cœur !", "", "coaching-pre-natal-coeur"],
    ["x", " Mon Adresse ", "mon-adresse"],
    ["", "", ""],
  ] as const) {
    fire($("[data-add]"), "click");
    field("title").value = title;
    field("slug").value = slug;
    const before = calls.length;
    fire($("form"), "submit");
    await until(() => calls.length > before);
    assert.equal((calls.at(-1)?.body as Item).slug, expected);
    await until(() => !$<HTMLDialogElement>("[data-editor]").open);
  }
});

test("the row to focus may be gone after a save", async () => {
  await mount("faqs", faqs());
  // The API answers without the moved row, removed meanwhile by someone else
  calls = fakeApi(() => Response.json(faqs().slice(0, 1)));
  press("b", "up");
  await until(() => rows().length === 1);
});
