// @ts-check
import node from "@astrojs/node";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// Content (prices, photos, FAQ…) comes from the API so Umut can edit it from
// /admin without a redeploy: pages are rendered on the server at request time.
// A page that never changes can opt back into static output with
// `export const prerender = true`.
export default defineConfig({
  site: process.env.SITE_URL ?? "https://umut-coaching.com",
  output: "server",
  adapter: node({ mode: "standalone" }),
  trailingSlash: "never",
  vite: {
    build: {
      // Scripts always in their own file: the Content-Security-Policy
      // (src/lib/csp.ts) blocks inline ones. Default limit for the rest
      assetsInlineLimit: (file) => (/\.m?[jt]s$|astro_type_script/.test(file) ? false : undefined),
    },
    plugins: [tailwindcss()],
    // In development the API runs apart (cd server && pnpm dev): forward /api
    // there, as nginx does in production, so uploaded images and the admin's
    // calls work on the same origin
    server: {
      proxy: {
        "/api": process.env.API_URL ?? "http://localhost:4000",
      },
    },
  },
});
