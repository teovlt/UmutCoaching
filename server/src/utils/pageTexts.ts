import { HttpError } from "../middleware/error.middleware.js";

// The pages whose texts are edited in /admin › Textes (D56). Keep in step
// with src/i18n/pages.ts, which holds the starting texts and the fields.
export const textPages = ["accueil", "a-propos", "methode", "services", "reserver"] as const;
export type TextPage = (typeof textPages)[number];

export const textLangs = ["fr", "en", "tr"] as const;

export type TextValues = Record<string, string | string[]>;
export type PageTexts = Record<(typeof textLangs)[number], TextValues>;

const MAX_LENGTH = 5000;
const MAX_ITEMS = 30;
const MAX_KEYS = 100;

export const isTextPage = (value: unknown): value is TextPage => textPages.includes(value as TextPage);

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const readText = (value: unknown): string => {
  if (typeof value !== "string") throw new HttpError(400, "Texte attendu : valeur refusée");
  const text = value.replace(/\r\n?/g, "\n").trim();
  if (text.length > MAX_LENGTH) throw new HttpError(400, `Texte trop long : ${MAX_LENGTH} caractères maximum par champ`);
  return text;
};

const readValues = (values: unknown): TextValues => {
  if (values === undefined) return {};
  if (!isObject(values)) throw new HttpError(400, "Expected an object of texts per language");
  const entries = Object.entries(values);
  if (entries.length > MAX_KEYS) throw new HttpError(400, "Too many texts");
  const clean: TextValues = {};
  for (const [key, value] of entries) {
    // Also keeps "$…", dots and "__proto__" out of MongoDB
    if (!/^[a-z][a-zA-Z0-9]{0,59}$/.test(key)) throw new HttpError(400, "Invalid text name");
    if (Array.isArray(value)) {
      if (value.length > MAX_ITEMS) throw new HttpError(400, `Liste trop longue : ${MAX_ITEMS} lignes maximum`);
      const items = value.map(readText).filter(Boolean);
      if (items.length) clean[key] = items;
    } else {
      const text = readText(value);
      if (text) clean[key] = text;
    }
  }
  return clean;
};

/** Checks and cleans what /admin sends for one page. Empty texts are left out: the site then shows its starting text. */
export const readPageTexts = (body: unknown): PageTexts => {
  if (!isObject(body)) throw new HttpError(400, "Expected a JSON object");
  return { fr: readValues(body.fr), en: readValues(body.en), tr: readValues(body.tr) };
};
