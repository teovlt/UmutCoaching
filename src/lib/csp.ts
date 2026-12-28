// Content-Security-Policy of the site (D52): the browser only runs our own
// scripts, so a script slipped into a page is blocked. Sent as a header by
// src/middleware.ts, and as a <meta> by AdminLayout (its pages are static
// files, which the middleware never sees). Production only: Vite's dev server
// needs inline scripts. A new third party (analytics, booking widget…) must be
// allowed here.
import { createHash } from "node:crypto";

/** The one inline script (BaseLayout), allowed by its hash: arms the CSS
 *  animations before the first paint, not with reduced motion */
export const motionScript = `if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("motion");`;

const hash = (script: string) => `'sha256-${createHash("sha256").update(script).digest("base64")}'`;

const directives = [
  "default-src 'self'",
  `script-src 'self' ${hash(motionScript)}`,
  // Inline styles carry animation indexes and bar heights (style="--i: 2")
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

/** For a <meta> tag, where frame-ancestors is not allowed */
export const cspMeta = directives.join("; ");
export const cspHeader = [...directives, "frame-ancestors 'self'"].join("; ");
