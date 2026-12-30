// Lets node:test run the project's TypeScript as it is (Node strips the
// types): resolves "@/…", extensionless and ".js" imports to the .ts files,
// and replaces what only exists inside Astro or Vite. Loaded with --import,
// by the site's tests and by those of server/.
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = new URL("../src/", import.meta.url);
const isFile = (url) => existsSync(url) && statSync(url).isFile();
const stub = (code) => `data:text/javascript,${encodeURIComponent(code)}`;

// Stands for `import.meta.env`: same length, so that coverage positions stay right
globalThis.ENV_ = {};

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "astro:middleware") return { url: stub("export const defineMiddleware = (fn) => fn;"), shortCircuit: true };
    const local = specifier.startsWith("@/") || (specifier.startsWith(".") && !context.parentURL?.includes("/node_modules/"));
    if (!local) return next(specifier, context);
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), src) : new URL(specifier, context.parentURL);
    if (/\.(jpg|png|svg)$/.test(url.pathname))
      return {
        url: stub(`export default { src: ${JSON.stringify(url.pathname.split("/").pop())}, width: 1, height: 1 };`),
        shortCircuit: true,
      };
    const base = url.pathname;
    for (const path of [base, `${base}.ts`, base.replace(/\.js$/, ".ts")]) {
      const candidate = new URL(`${pathToFileURL(decodeURIComponent(path)).href}${url.search}`);
      if (isFile(fileURLToPath(candidate))) return next(candidate.href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    const loaded = next(url, context);
    if (!url.startsWith(src.href)) return loaded;
    const source = readFileSync(fileURLToPath(url), "utf8");
    if (!source.includes("import.meta.env")) return loaded;
    return { ...loaded, source: String(loaded.source).replaceAll("import.meta.env", "globalThis.ENV_") };
  },
});
