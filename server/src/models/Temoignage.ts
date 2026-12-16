import { type InferSchemaType, Schema, model } from "mongoose";
import { displayFields, imageField, toJSON } from "./shared.js";

// A client testimonial. It cannot be saved without the client's written
// consent (CLAUDE.md, D8): `consent` must be true, and the date it was given
// is recorded.
const temoignageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    context: { type: String, default: "", trim: true },
    quote: { type: String, required: true, trim: true },
    // e.g. "−8 kg · 16 sem.", only a figure the client confirmed
    metric: { type: String, default: "", trim: true },
    consent: {
      type: Boolean,
      required: true,
      validate: { validator: (v: boolean) => v === true, message: "Le consentement écrit du client est obligatoire" },
    },
    consentDate: { type: Date, required: true },
    photo: imageField,
    // The client's own rating, 1 to 5 stars (D35); empty = no stars shown,
    // never a default score
    rating: { type: Number, min: 1, max: 5, default: null },
    // Shown in the home page hero (D35); with none checked, the first one is
    hero: { type: Boolean, default: false },
    ...displayFields,
  },
  { timestamps: true, toJSON },
);

// One review in the hero at a time: ticking one unticks the others
const keepOneHero = async function (doc: { _id: unknown; hero?: boolean } | null) {
  if (doc?.hero) await Temoignage.updateMany({ _id: { $ne: doc._id }, hero: true }, { $set: { hero: false } });
};
temoignageSchema.post("save", keepOneHero);
temoignageSchema.post("findOneAndUpdate", keepOneHero);

export type TemoignageDocument = InferSchemaType<typeof temoignageSchema>;

export const Temoignage = model("Temoignage", temoignageSchema);
