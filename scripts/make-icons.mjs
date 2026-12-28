// Builds public/favicon.ico (16, 32, 48 px) and public/apple-touch-icon.png
// (180 px) from the official SVGs. Run: node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(fileURLToPath(import.meta.url), "../..");
const brand = (name) => readFileSync(join(root, "src/assets/brand", name));
// The SVGs are 100 units wide: a high density keeps the edges sharp
const png = (svg, size) => sharp(svg, { density: 400 }).resize(size, size).png();

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((size) => png(brand("umut-favicon.svg"), size).toBuffer()));

// ICO: 6-byte header, one 16-byte entry per image, then the PNG files
const header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((image, i) => {
  const entry = 6 + 16 * i;
  header.writeUInt8(sizes[i], entry);
  header.writeUInt8(sizes[i], entry + 1);
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(image.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
writeFileSync(join(root, "public/favicon.ico"), Buffer.concat([header, ...images]));

// iOS rounds the corners itself and shows transparency as black: fill them
// with the icon's own background
const appIcon = brand("umut-app-icon.svg");
const background = appIcon.toString().match(/<rect[^>]*fill="(#[0-9A-F]{6})"/i)[1];
await png(appIcon, 180).flatten({ background }).toFile(join(root, "public/apple-touch-icon.png"));
