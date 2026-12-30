import assert from "node:assert/strict";
import { test } from "node:test";
import { pageTexts, type PageKey } from "../src/i18n/pages.ts";
import { textFields, textScreens, textSpecs } from "../src/lib/admin/texts.ts";
import { changedTexts, resolveTexts, withZone } from "../src/lib/texts.ts";

const start = { title: "Titre", items: ["a", "b"] };
const pages = Object.keys(pageTexts) as PageKey[];

test("without changes, the starting texts are shown", () => {
  for (const nothing of [undefined, null, {}, "x"]) assert.deepEqual(resolveTexts(start, nothing), start);
});

test("a changed text replaces the starting one, the others stay", () => {
  assert.deepEqual(resolveTexts(start, { title: "Nouveau" }), { title: "Nouveau", items: ["a", "b"] });
  assert.deepEqual(resolveTexts(start, { items: ["c"] }), { title: "Titre", items: ["c"] });
});

test("empty, unknown or malformed changes are ignored", () => {
  assert.deepEqual(resolveTexts(start, { title: "  ", items: [], other: "x" }), start);
  assert.deepEqual(resolveTexts(start, { title: ["x"], items: "x" }), start);
  assert.deepEqual(resolveTexts(start, { title: 3, items: [1] }), start);
});

test("an inherited property is never taken for a change", () => {
  assert.deepEqual(resolveTexts({ constructor: "Texte" }, {}), { constructor: "Texte" });
});

test("only the texts that differ are stored", () => {
  assert.deepEqual(changedTexts(start, start), {});
  assert.deepEqual(changedTexts(start, { title: "Titre", items: ["a"] }), { items: ["a"] });
  assert.deepEqual(changedTexts(start, { title: "" }), {});
});

test("the area replaces {zone}, even with a $ in it", () => {
  assert.equal(withZone("à {zone}, {zone}", "Genève $&"), "à Genève $&, Genève $&");
  assert.equal(withZone("sans zone", "Genève"), "sans zone");
});

for (const page of pages) {
  test(`${page}: the three languages have the same texts, ready to be edited`, () => {
    const names = Object.keys(pageTexts[page].fr);
    for (const lang of ["fr", "en", "tr"] as const) {
      const texts: Record<string, string | string[]> = pageTexts[page][lang];
      assert.deepEqual(Object.keys(texts), names);
      for (const [name, text] of Object.entries(texts)) {
        assert.equal(Array.isArray(text), Array.isArray((pageTexts[page].fr as typeof texts)[name]), `${lang}.${name}`);
        // The form trims what it reads: an untrimmed text would look changed
        for (const line of [text].flat()) assert.ok(line && line === line.trim(), `${lang}.${name}`);
      }
    }
  });

  test(`${page}: every text has its field in /admin, of the right kind`, () => {
    const texts: Record<string, string | string[]> = pageTexts[page].fr;
    assert.deepEqual(textSpecs[page].map((spec) => spec.key).sort(), Object.keys(texts).sort());
    for (const spec of textSpecs[page]) assert.equal(spec.kind === "lines", Array.isArray(texts[spec.key]), spec.key);
    const fields = textFields(page);
    assert.equal(fields.length, textSpecs[page].length * 3);
    assert.equal(new Set(fields.map((field) => field.name)).size, fields.length);
    assert.ok(fields.filter((field) => !field.lang).every((field) => field.name.startsWith("fr.")));
    assert.ok(fields.filter((field) => field.lang).every((field) => field.name.startsWith(`${field.lang}.`)));
  });
}

test("every page has its tab", () => {
  assert.deepEqual(textScreens.map((screen) => screen.page).sort(), [...pages].sort());
});
