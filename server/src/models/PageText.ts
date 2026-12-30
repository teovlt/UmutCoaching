import { Schema, model } from "mongoose";
import { type PageTexts, textPages } from "../utils/pageTexts.js";

// Texts of one public page changed in /admin › Textes (D56), per language.
// Only the changed ones are stored: the others stay the starting texts of
// src/i18n/pages.ts. Values are checked by readPageTexts before they get here.
const pageTextSchema = new Schema(
  {
    page: { type: String, enum: textPages, required: true, unique: true, immutable: true },
    fr: { type: Schema.Types.Mixed, default: {} },
    en: { type: Schema.Types.Mixed, default: {} },
    tr: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false },
);

export const PageText = model("PageText", pageTextSchema);

/** Changed texts by page: `{ accueil: { fr: { … }, en: { … }, tr: { … } } }` */
export const getPageTexts = async (): Promise<Record<string, PageTexts>> => {
  const docs = await PageText.find().lean();
  return Object.fromEntries(docs.map(({ page, fr, en, tr }) => [page, { fr: fr ?? {}, en: en ?? {}, tr: tr ?? {} }]));
};
