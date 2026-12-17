import { type InferSchemaType, Schema, model } from "mongoose";
import { displayFields, text, toJSON, translations } from "./shared.js";

// One photo of the home page gallery (the scrolling photo band), managed in
// /admin › Photos › Galerie (docs/05-decisions.md D40): add, hide, reorder,
// delete. The file is converted to WebP by the API on upload.
const photoSchema = new Schema(
  {
    image: {
      url: { type: String, default: "", trim: true },
      // What the photo shows, read by Google and screen readers
      alt: { type: String, default: "", trim: true },
    },
    ...translations(() => ({ alt: text() })),
    ...displayFields,
  },
  { timestamps: true, toJSON },
);

export type PhotoDocument = InferSchemaType<typeof photoSchema>;

export const Photo = model("Photo", photoSchema);
