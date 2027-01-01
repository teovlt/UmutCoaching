// Shared logic of the public site: languages, prices, links, routing
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { bookingHref, isActive, legalNav, mainNav } from "../src/data/navigation.ts";
import { isPlaceholder, PLACEHOLDER, site, siteTexts } from "../src/data/site.ts";
import { stock } from "../src/data/stock.ts";
import { galleryDefaults, programmeDefault, umut, umutGallery } from "../src/data/umut.ts";
import { isLang, locales, localePath, splitLocale } from "../src/i18n/config.ts";
import { ui } from "../src/i18n/ui.ts";
import { basics, guides, problems, shortcutGroups, toField } from "../src/lib/admin/documentation.ts";
import { fieldId } from "../src/lib/admin/schemas.ts";
import { adminSections } from "../src/lib/admin/sections.ts";
import { cspHeader, cspMeta, motionScript } from "../src/lib/csp.ts";
import { keepHyphens, priceParts, priceText, pricingConditions, programmeMeta, whatsappHref } from "../src/lib/format.ts";
import { cropOf, cropStyle } from "../src/lib/crop.ts";
import { isLongQuote, reviewPhotos } from "../src/lib/reviews.ts";
import { detectNetwork, networkGlyphs, networkHandle } from "../src/lib/socials.ts";
import type { Image } from "../src/lib/types.ts";
import { onRequest } from "../src/middleware.ts";
import { GET } from "../src/pages/robots.txt.ts";

const spaces = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

test("languages: French at the root, the others under a prefix", () => {
  assert.equal(isLang("tr"), true);
  assert.equal(isLang("de"), false);
  assert.equal(isLang(undefined), false);
  assert.equal(localePath("fr", "/methode"), "/methode");
  assert.equal(localePath("en", "/methode"), "/en/methode");
  assert.equal(localePath("tr", "/"), "/tr");
  assert.equal(localePath("en", "/#avis"), "/en#avis");
  assert.deepEqual(splitLocale("/en/methode/"), { lang: "en", path: "/methode" });
  assert.deepEqual(splitLocale("/tr"), { lang: "tr", path: "/" });
  assert.deepEqual(splitLocale("/"), { lang: "fr", path: "/" });
  assert.deepEqual(splitLocale("/fr/methode"), { lang: "fr", path: "/fr/methode" });
  for (const lang of locales)
    for (const path of ["/", "/programmes/x"]) assert.deepEqual(splitLocale(localePath(lang, path)), { lang, path });
});

test("routing: translated pages are the French ones, the rest has no translation", async () => {
  const visit = async (path: string) => {
    const context = { url: new URL(path, "https://example.test"), locals: {} as Record<string, string> };
    let to = "";
    await onRequest(context as never, (async (target = "same") => ((to = String(target)), new Response())) as never);
    return { to, ...context.locals };
  };
  assert.deepEqual(await visit("/methode"), { to: "same", lang: "fr", path: "/methode" });
  assert.deepEqual(await visit("/en/methode?a=1"), { to: "/methode?a=1", lang: "en", path: "/methode" });
  for (const path of ["/en/admin", "/tr/api/health", "/en/sitemap.xml", "/tr/robots.txt"]) assert.equal((await visit(path)).to, "/404");
  assert.equal((await visit("/tr/administration")).to, "/administration");
});

test("in production, pages only run the site's own scripts (CSP)", async () => {
  const env = (globalThis as unknown as { ENV_: { PROD?: boolean } }).ENV_;
  const policy = async (type?: string) => {
    const answer = new Response(null, { headers: type ? { "Content-Type": type } : {} });
    const context = { url: new URL("https://example.test/"), locals: {} };
    return ((await onRequest(context as never, (async () => answer) as never)) as Response).headers.get("Content-Security-Policy");
  };
  assert.equal(await policy("text/html"), null);
  env.PROD = true;
  assert.equal(await policy("text/html; charset=utf-8"), cspHeader);
  assert.deepEqual([await policy("image/png"), await policy()], [null, null]);
  delete env.PROD;
  const scripts = cspHeader.split("; ").find((rule) => rule.startsWith("script-src"));
  assert.equal(scripts, `script-src 'self' 'sha256-${createHash("sha256").update(motionScript).digest("base64")}'`);
  // Browsers ignore frame-ancestors in a <meta>
  assert.doesNotMatch(cspMeta, /frame-ancestors/);
});

test("robots.txt: the API is closed, its photos are not", async () => {
  const text = await (GET as unknown as (c: { site: URL }) => Response)({ site: new URL("https://example.test") }).text();
  assert.match(text, /Allow: \/api\/uploads\/\nDisallow: \/api\/\n\nSitemap: https:\/\/example\.test\/sitemap\.xml/);
});

test("photos of a review: one, a whole pair, or none", () => {
  const [before, after, photo] = ["b", "a", "p"].map((url) => ({ url, alt: "" })) as [Image, Image, Image];
  const none = { url: "", alt: "" };
  assert.deepEqual(reviewPhotos({ photo }), { kind: "single", photo });
  assert.equal(reviewPhotos({}), null);
  assert.equal(reviewPhotos({ photo: none }), null);
  assert.deepEqual(reviewPhotos({ photoMode: "avant-apres", before, after, photo }), { kind: "pair", before, after });
  assert.equal(reviewPhotos({ photoMode: "avant-apres", before, after: none, photo }), null);
  assert.equal(reviewPhotos({ photoMode: "avant-apres", photo }), null);
});

test("a review over 180 characters is long", () => {
  assert.deepEqual(
    [180, 181].map((length) => isLongQuote("a".repeat(length))),
    [false, true],
  );
});

test("framing of a photo: complete, and never outside the photo", () => {
  assert.deepEqual(cropOf({}), { zoom: 1, x: 50, y: 25 });
  assert.deepEqual(cropOf({ zoom: 9, x: -5, y: 130 }), { zoom: 3, x: 0, y: 100 });
  assert.deepEqual(cropOf({ zoom: 0, x: Number.NaN, y: 60 }), { zoom: 1, x: 50, y: 60 });
  assert.equal(cropStyle({ zoom: 2, x: 90, y: 61 }), "object-position: 90% 61%; transform-origin: 90% 61%; transform: scale(2)");
});

test("the manual covers every section, and its shortcuts lead to real fields", () => {
  const covered = guides.map((guide) => guide.section);
  assert.deepEqual(new Set(covered), new Set(adminSections.map((s) => s.key).filter((key) => key !== "documentation")));
  assert.throws(() => toField("infos", "nowhere"), /no field "nowhere"/);
  const ids = new Set(
    guides.flatMap(({ forms = [] }) => forms.flatMap((f) => f.fields.map(({ name }) => `${f.href}#${fieldId(f.prefix, name)}`))),
  );
  const howTos = [...basics, ...problems, ...guides.flatMap((guide) => guide.howTos)];
  const links = [...shortcutGroups.flatMap((group) => group.items), ...howTos.flatMap((howTo) => howTo.links ?? [])];
  for (const { href } of links) if (/#(?!ajouter|.*-title$)/.test(href)) assert.ok(ids.has(href), href);
});

test("every language has the same interface texts", () => {
  const shape = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(shape)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value)
              .map(([k, v]) => [k, shape(v)])
              .sort(),
          )
        : typeof value;
  for (const lang of locales) {
    assert.deepEqual(shape(ui[lang]), shape(ui.fr), lang);
    assert.match(ui[lang].results.photoOf("Léa"), /Léa/);
    assert.match(ui[lang].card.seeDetailOf("Force"), /Force/);
    assert.ok(siteTexts[lang].tagline);
  }
});

test("navigation: the current page and its sub-pages are active", () => {
  assert.equal(isActive("/programmes/x", "/programmes"), true);
  assert.equal(isActive("/programmes/", "/programmes"), true);
  assert.equal(isActive("/programmes-x", "/programmes"), false);
  assert.equal(isActive("/", "/programmes"), false);
  assert.equal(isActive("/", "/"), true);
  for (const { key } of mainNav) assert.ok(ui.fr.nav[key]);
  assert.equal(legalNav.length, 2);
  assert.equal(bookingHref, "/reserver");
});

test("placeholders are recognised", () => {
  for (const value of ["", null, undefined, PLACEHOLDER, site.address, " [x] "]) assert.equal(isPlaceholder(value), true);
  assert.equal(isPlaceholder("Genève"), false);
});

test("prices: amount, label, or nothing", () => {
  const price = { priceFrom: 1290.5, priceUnit: "/ mois", priceLabel: "", currency: "EUR" as const };
  assert.equal(spaces(priceText(price, "fr")), `${ui.fr.price.from} 1 290,5 € / mois`);
  assert.equal(spaces(priceText({ ...price, currency: "CHF", priceUnit: "" }, "en")), `${ui.en.price.from} 1,290.5 CHF`);
  assert.equal(priceText({ ...price, priceLabel: "sur devis" }, "fr"), "sur devis");
  assert.equal(priceText({ ...price, priceFrom: null } as never, "fr"), "");
  assert.deepEqual(priceParts({ priceUnit: "", priceLabel: "", currency: "EUR" } as never, "fr"), { kind: "unknown" });
  assert.equal(priceParts({ ...price, priceFrom: 0 }, "fr").kind, "amount");
  assert.equal(programmeMeta({ format: "salle", duration: "60 min" }, "fr"), `${ui.fr.formats.salle} · 60 min`);
  assert.equal(programmeMeta({ format: "en-ligne", duration: "" }, "tr"), ui.tr.formats["en-ligne"]);
});

test("the VAT mention joins the conditions once it is known", () => {
  assert.deepEqual(pricingConditions({ pricingTerms: ["a"], legal: { vat: PLACEHOLDER } }), ["a"]);
  assert.deepEqual(pricingConditions({ pricingTerms: ["a"], legal: { vat: "TVA non applicable" } }), ["a", "TVA non applicable"]);
});

test("WhatsApp links", () => {
  assert.equal(whatsappHref("06 31 00 00 00"), "https://wa.me/33631000000");
  assert.equal(whatsappHref("+41 79 000 00 00", "Salut & à bientôt"), "https://wa.me/41790000000?text=Salut%20%26%20%C3%A0%20bient%C3%B4t");
  assert.equal(whatsappHref(PLACEHOLDER), undefined);
  assert.equal(whatsappHref("à venir"), undefined);
});

test("inverted pronouns never break at the hyphen", () => {
  assert.equal(keepHyphens("Pourquoi suis-je là ? Dit-il, a-t-elle"), "Pourquoi suis\u2011je là ? Dit\u2011il, a\u2011t\u2011elle");
  assert.equal(keepHyphens("check-in, sous-tenir"), "check-in, sous-tenir");
});

test("social networks: recognised by name or address", () => {
  const cases = {
    instagram: "https://instagram.com/a",
    tiktok: "https://tiktok.com/@a",
    youtube: "https://youtu.be/a",
    facebook: "https://fb.com/a",
    linkedin: "https://linkedin.com/in/a",
    whatsapp: "https://wa.me/33",
    x: "https://x.com/a",
    web: "https://example.test",
  };
  for (const [network, url] of Object.entries(cases)) {
    assert.equal(detectNetwork("", url), network);
    assert.ok(networkGlyphs[detectNetwork("", url)]);
  }
  assert.equal(detectNetwork("Twitter", ""), "x");
  assert.equal(detectNetwork("Facebook", ""), "facebook");
  assert.equal(detectNetwork("WhatsApp", ""), "whatsapp");
  assert.equal(networkHandle("https://www.tiktok.com/@umut"), "@umut");
  assert.equal(networkHandle("https://instagram.com/umut/"), "@umut");
  assert.equal(networkHandle("https://instagram.com"), "");
  assert.equal(networkHandle("umut"), "");
});

test("photos: described in every language, one stable default per offer", () => {
  for (const photo of [...Object.values(umut), ...Object.values(stock), ...umutGallery, ...galleryDefaults]) {
    for (const lang of locales) assert.ok(photo.alt[lang]);
  }
  for (const photo of Object.values(stock)) assert.match(photo.url, /^https:\/\/unsplash\.com\/photos\/./);
  assert.equal(programmeDefault("coaching-individuel"), umut.seance);
  assert.equal(programmeDefault("nouvelle-offre"), programmeDefault("nouvelle-offre"));
  assert.ok(programmeDefault("").alt.fr);
});

test("no file escapes the coverage", async () => {
  // Node only measures the files that were loaded: load them all
  const src = new URL("../src/", import.meta.url);
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts") && !file.endsWith(".d.ts"));
  assert.ok(files.length > 20);
  for (const file of files) await import(new URL(file, src).href);
});

test("the .astro files hold no script of their own", () => {
  // The coverage cannot read them: a <script> only imports a start function
  // from a .ts file and calls it. The one line that must run before the first
  // paint is in csp.ts, tested above.
  const src = new URL("../src/", import.meta.url);
  // Windows gives "\\" between folders
  const pages = readdirSync(src, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith(".astro"));
  const code = new Map(pages.map((file) => [file, readFileSync(new URL(file, src), "utf8")]));
  for (const [file, source] of code) {
    for (const [, attributes = "", script = ""] of source.matchAll(/<script([^>]*[^>/])?>([\s\S]*?)<\/script>/g)) {
      assert.equal(attributes, "", file);
      assert.match(script, /^\s*import \{ (start\w+) \} from "@\/[\w/]+";\s*\1\(\);\s*$/, file);
    }
  }
  assert.equal(code.get("layouts/BaseLayout.astro")?.match(/is:inline/g)?.length, 1);

  // The elements the scripts look for are in the pages (or made by the scripts)
  const everything = [...code.values()].join();
  const scripts = readdirSync(new URL("scripts/", src), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts"));
  const all = scripts.map((file) => readFileSync(new URL(`scripts/${file}`, src), "utf8"));
  for (const script of all) {
    for (const [, name = ""] of script.matchAll(/\[(data-[a-z-]+)[\]=]/g)) {
      const key = name.slice(5).replace(/-(.)/g, (_, letter: string) => letter.toUpperCase());
      assert.ok(
        everything.includes(name) || all.some((other) => other.includes(`dataset.${key} =`) || other.includes(`toggleAttribute("${name}"`)),
        name,
      );
    }
  }
});
