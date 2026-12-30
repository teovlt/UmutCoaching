// The site's reading of the API: fallbacks, translations, short cache
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { PLACEHOLDER, site, siteTexts } from "../src/data/site.ts";
import { pageTexts } from "../src/i18n/pages.ts";

let data: Record<string, unknown> = {};
const asked: string[] = [];
mock.method(globalThis, "fetch", async (url: string) => {
  asked.push(url);
  const path = url.replace(/^.*?\/api/, "");
  if (data[path] === "down") throw new Error("down");
  if (data[path] === "odd") throw "not an Error";
  if (data[path] === "broken") return new Response("", { status: 500 });
  return path in data ? Response.json(data[path]) : new Response("", { status: 404 });
});
const errors = mock.method(console, "error", () => {});

delete process.env.API_URL;
const api = await import("../src/lib/api.ts");

let clock = 1e9;
mock.method(Date, "now", () => clock);
/** Sets the API's content, once the previous answers are no longer cached */
const serve = (next: typeof data) => {
  data = next;
  clock += 60_000;
};

test("the API is on this computer unless API_URL says otherwise (api-url.test.ts)", async () => {
  serve({});
  await api.getFaqs();
  assert.equal(asked.at(-1), "http://localhost:4000/api/faqs");
});

test("one request per page load, asked again a few seconds later", async () => {
  serve({ "/faqs": [] });
  const before = asked.length;
  await Promise.all([api.getFaqs(), api.getFaqs()]);
  assert.equal(asked.length, before + 1);
  clock += 5000;
  await api.getFaqs();
  assert.equal(asked.length, before + 2);
});

test("a failing API never breaks a page, and is asked again at once", async () => {
  serve({ "/faqs": "broken", "/programmes": "down", "/videos": "odd" });
  errors.mock.resetCalls();
  assert.deepEqual(await api.getFaqs(), []);
  assert.deepEqual(await api.getProgrammes(), []);
  assert.deepEqual(await api.getVideos(), []);
  assert.equal(errors.mock.callCount(), 3);
  data = { "/faqs": [{ question: "Q", pages: [] }] };
  assert.equal((await api.getFaqs()).length, 1);
});

test("translations lie over the French texts, empty ones do not", async () => {
  const programme = {
    title: "Force",
    summary: "Résumé",
    includes: ["a"],
    i18n: { en: { title: "Strength", summary: " ", includes: [], steps: [{ label: "x" }], other: 3 } },
  };
  serve({ "/programmes": [programme], "/programmes/slug/a%2Fb": programme });
  const [en] = await api.getProgrammes("en");
  assert.deepEqual([en?.title, en?.summary, en?.includes, en?.steps?.length], ["Strength", "Résumé", ["a"], 1]);
  assert.equal((await api.getProgrammes())[0]?.title, "Force");
  assert.equal((await api.getProgramme("a/b", "en"))?.title, "Strength");
  assert.equal((await api.getProgramme("a/b", "tr"))?.title, "Force");
  errors.mock.resetCalls();
  assert.equal(await api.getProgramme("rien"), undefined);
  // An unknown page is not an incident
  assert.equal(errors.mock.callCount(), 0);
});

test("FAQ of a page, reviews and videos with a file", async () => {
  serve({
    "/faqs": [
      { question: "A", pages: ["accueil"] },
      { question: "B", pages: ["tarifs"] },
    ],
    "/temoignages": [{ name: "Léa" }],
    "/videos": [
      { title: "V", file: { url: "/v.mp4" }, i18n: { tr: { title: "T" } } },
      { title: "vide", file: { url: "" } },
      { title: "rien" },
    ],
  });
  assert.deepEqual(
    (await api.getFaqs("tarifs")).map((faq) => faq.question),
    ["B"],
  );
  assert.equal((await api.getTemoignages()).length, 1);
  assert.deepEqual(
    (await api.getVideos("tr")).map((video) => video.title),
    ["T"],
  );
  assert.deepEqual(
    (await api.getVideos()).map((video) => video.title),
    ["V"],
  );
});

test("gallery: nothing means the API is down, empty means no photo", async () => {
  serve({
    "/photos": [{ image: { url: "/a.webp", alt: "Salle" }, i18n: { en: { alt: "Gym" }, tr: { alt: " " } } }, { image: { url: "" } }],
  });
  assert.deepEqual(await api.getGallery(), [{ url: "/a.webp", alt: "Salle" }]);
  assert.deepEqual(await api.getGallery("en"), [{ url: "/a.webp", alt: "Gym" }]);
  assert.deepEqual(await api.getGallery("tr"), [{ url: "/a.webp", alt: "Salle" }]);
  serve({ "/photos": "down" });
  assert.equal(await api.getGallery(), undefined);
});

test("texts: the starting ones, with the changed ones over them", async () => {
  serve({});
  assert.deepEqual(await api.getTexts("accueil"), pageTexts.accueil.fr);
  serve({ "/texts": { accueil: { en: { ctaTitle: "New" } } } });
  assert.equal((await api.getTexts("accueil", "en")).ctaTitle, "New");
  assert.deepEqual(await api.getTexts("accueil", "fr"), pageTexts.accueil.fr);
});

test("settings with the API down: the defaults, and visible placeholders", async () => {
  serve({ "/settings": "down" });
  const fr = await api.getSettings();
  assert.deepEqual([fr.phone, fr.hours, fr.metrics, fr.about.tags], [site.phone, site.hours, [], []]);
  assert.equal(fr.legal.siret, PLACEHOLDER);
  assert.match(fr.legal.qualification, /EREPS/);
  assert.deepEqual(fr.photos.hero, { url: "", alt: "" });
  assert.deepEqual((await api.getSettings("en")).pricingTerms, siteTexts.en.pricingTerms);
});

test("settings from the API, in each language", async () => {
  serve({
    "/settings": {
      city: "Genève",
      phone: " ",
      currency: "CHF",
      hours: "lundi",
      socials: [{ label: "X", url: "https://x.com" }],
      pricingTerms: ["Une condition", " "],
      metrics: [
        { value: "12", unit: "sem.", label: "programme" },
        { value: " ", unit: "", label: "vide" },
      ],
      about: { title: "Titre", text: "Texte", tags: ["force"] },
      photos: { hero: { url: "/h.webp", alt: "Umut" } },
      legal: { siret: "123" },
      i18n: {
        en: {
          hours: "Monday",
          aboutTitle: "Title",
          aboutText: "",
          aboutTags: ["strength"],
          pricingTerms: ["A term"],
          metrics: [{ value: "12", unit: "wks", label: "plan" }],
        },
      },
    },
  });
  const fr = await api.getSettings("fr");
  assert.deepEqual([fr.city, fr.phone, fr.currency, fr.hours, fr.pricingTerms], ["Genève", site.phone, "CHF", "lundi", ["Une condition"]]);
  assert.deepEqual(
    [fr.metrics.length, fr.about.title, fr.socials[0]?.label, fr.photos.hero.url, fr.legal.siret],
    [1, "Titre", "X", "/h.webp", "123"],
  );
  const en = await api.getSettings("en");
  assert.deepEqual(
    [en.hours, en.about, en.pricingTerms, en.metrics[0]?.unit],
    ["Monday", { title: "Title", text: "Texte", tags: ["strength"] }, ["A term"], "wks"],
  );
  // Nothing in Turkish: French content, but never the French default wording
  const tr = await api.getSettings("tr");
  assert.deepEqual(
    [tr.hours, tr.about.tags, tr.metrics[0]?.unit, tr.pricingTerms],
    [siteTexts.tr.hours, ["force"], "sem.", siteTexts.tr.pricingTerms],
  );
});
