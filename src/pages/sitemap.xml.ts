// /sitemap.xml, built at request time: a service added, renamed or hidden in
// /admin is up to date without a redeploy (D49). Every page is listed in fr,
// en and tr, each with its hreflang alternates (same ones as BaseLayout).
// A new public page must be added to `pages`.
import type { APIRoute } from "astro";
import { defaultLang, languages, localePath, locales } from "@/i18n/config";
import { getProgrammesOrThrow } from "@/lib/api";

const pages = ["/", "/programmes", "/methode", "/a-propos", "/reserver", "/mentions-legales", "/confidentialite"];

const escapeXml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const GET: APIRoute = async ({ site }) => {
  let programmes;
  try {
    programmes = await getProgrammesOrThrow();
  } catch (err) {
    // Better no answer than a sitemap without the services: crawlers retry
    console.error("[sitemap] services unavailable:", err instanceof Error ? err.message : err);
    return new Response("Service unavailable", { status: 503, headers: { "Retry-After": "300" } });
  }

  const entries: { path: string; lastmod?: string | undefined }[] = [
    ...pages.map((path) => ({ path })),
    ...programmes.filter((p) => p.visible).map((p) => ({ path: `/programmes/${p.slug}`, lastmod: p.updatedAt })),
  ];
  const href = (path: string) => escapeXml(new URL(path, site).href);

  const urls = entries.flatMap(({ path, lastmod }) => {
    const alternates = [
      ...locales.map((lang) => ({ hreflang: languages[lang].htmlLang, path: localePath(lang, path) })),
      { hreflang: "x-default", path: localePath(defaultLang, path) },
    ].map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${href(alt.path)}"/>`);
    return locales.map((lang) =>
      [
        "  <url>",
        `    <loc>${href(localePath(lang, path))}</loc>`,
        ...(lastmod ? [`    <lastmod>${escapeXml(lastmod)}</lastmod>`] : []),
        ...alternates,
        "  </url>",
      ].join("\n"),
    );
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
