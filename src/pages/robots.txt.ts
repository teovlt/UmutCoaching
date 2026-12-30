// /robots.txt, served by Astro so the sitemap address follows SITE_URL.
// /admin is not listed on purpose: its pages answer noindex, which crawlers
// only see if they may fetch them. Uploaded photos stay open (image search).
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) =>
  new Response(
    ["User-agent: *", "Allow: /api/uploads/", "Disallow: /api/", "", `Sitemap: ${new URL("/sitemap.xml", site).href}`, ""].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
