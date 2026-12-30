// Builds the link preview images (Open Graph, 1200×630) in fr / en / tr from
// the brand: colours of tokens.css, official lockup, site fonts. Screenshots
// them with headless Chrome into public/og/. Run: node scripts/make-og-images.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(import.meta.url), "../..");
const chrome = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const read = (path) => readFileSync(join(root, path), "utf8");
const font = (path) => pathToFileURL(join(root, "node_modules/@fontsource", path)).href;

const tokens = read("src/styles/tokens.css");
const color = (name) => tokens.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]+)`, "i"))[1];
const lockup = read("src/assets/brand/umut-lockup.svg");

const texts = {
  fr: { tagline: "Mesurer. Ajuster. Progresser.", label: "coach musculation" },
  en: { tagline: "Measure. Adjust. Progress.", label: "strength coach" },
  tr: { tagline: "Ölç. Ayarla. İlerle.", label: "fitness koçu" },
};
const area = "Bellegarde-sur-Valserine · Pays de Gex · Genève";

const face = (family, weight, subset, file) =>
  `@font-face{font-family:"${family}";font-weight:${weight};src:url("${font(file)}");unicode-range:${subset}}`;
const latin = "U+0000-00FF,U+2000-206F";
const latinExt = "U+0100-02FF";

const out = join(root, "public/og");
const tmp = mkdtempSync(join(tmpdir(), "umut-og-"));
mkdirSync(out, { recursive: true });

for (const [lang, t] of Object.entries(texts)) {
  const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
${face("Grotesk", 700, latin, "space-grotesk/files/space-grotesk-latin-700-normal.woff2")}
${face("Grotesk", 700, latinExt, "space-grotesk/files/space-grotesk-latin-ext-700-normal.woff2")}
${face("Mono", 400, latin, "space-mono/files/space-mono-latin-400-normal.woff2")}
${face("Mono", 400, latinExt, "space-mono/files/space-mono-latin-ext-400-normal.woff2")}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;padding:72px;background:${color("labo")};color:${color("graphite")};display:flex;flex-direction:column;justify-content:space-between}
svg{height:76px;width:auto;align-self:flex-start}
h1{font:700 92px/1.02 Grotesk;letter-spacing:-.04em;max-width:10ch}
p{font:400 24px/1.4 Mono;color:${color("mesure")};border-top:1px solid ${color("graphite")};padding-top:24px;display:flex;justify-content:space-between}
</style><body>${lockup}<h1>${t.tagline.split(" ").join("<br>")}</h1><p><span>${t.label}</span><span>${area}</span></p></body></html>`;
  const page = join(tmp, `${lang}.html`);
  writeFileSync(page, html);
  execFileSync(chrome, [
    "--headless=new",
    "--hide-scrollbars",
    `--user-data-dir=${join(tmp, "profile")}`,
    "--allow-file-access-from-files",
    "--virtual-time-budget=3000",
    "--window-size=1200,630",
    `--screenshot=${join(out, `${lang}.png`)}`,
    pathToFileURL(page).href,
  ]);
}
rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
