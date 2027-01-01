import { type InferSchemaType, Schema, model } from "mongoose";
import { HttpError } from "../middleware/error.middleware.js";
import { croppedImageField, displayFields, imageField, toJSON } from "./shared.js";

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
    // One photo of the client, or a before / after pair (D51)
    photoMode: { type: String, enum: ["photo", "avant-apres"], default: "photo" },
    photo: imageField,
    before: croppedImageField,
    after: croppedImageField,
    // Written consent for the before / after photos, on top of `consent`
    photoConsent: { type: Boolean, default: false },
    // The client's own rating, 1 to 5 stars (D35); empty = no stars shown,
    // never a default score
    rating: { type: Number, min: 1, max: 5, default: null },
    // Shown in the home page hero (D35); with none checked, the first one is
    hero: { type: Boolean, default: false },
    ...displayFields,
  },
  { timestamps: true, toJSON },
);

type PhotoFields = {
  photoMode?: string | null;
  before?: { url?: string | null } | null;
  after?: { url?: string | null } | null;
  photoConsent?: boolean | null;
};

/** A before / after pair needs both photos and the client's consent for them */
const checkPair = ({ photoMode, before, after, photoConsent }: PhotoFields) => {
  if (photoMode !== "avant-apres") return;
  if (!before?.url || !after?.url) throw new HttpError(400, "Ajoutez les deux photos, avant et après, ou choisissez « Une seule photo »");
  if (!photoConsent) throw new HttpError(400, "L’accord écrit du client pour ses photos avant / après est obligatoire");
};

temoignageSchema.pre("validate", function () {
  checkPair(this as PhotoFields);
});

// An update can be partial (e.g. only `visible`): check it over the saved review
temoignageSchema.pre("findOneAndUpdate", async function () {
  const update = this.getUpdate() as PhotoFields & { $set?: PhotoFields };
  const changes: PhotoFields = { ...update, ...update.$set };
  if (!["photoMode", "before", "after", "photoConsent"].some((key) => key in changes)) return;
  const saved = await this.model.findOne(this.getQuery()).lean<PhotoFields>();
  checkPair({ ...saved, ...changes });
});

// One review in the hero at a time: ticking one unticks the others
const keepOneHero = async function (doc: { _id: unknown; hero?: boolean } | null) {
  if (doc?.hero) await Temoignage.updateMany({ _id: { $ne: doc._id }, hero: true }, { $set: { hero: false } });
};
temoignageSchema.post("save", keepOneHero);
temoignageSchema.post("findOneAndUpdate", keepOneHero);

export type TemoignageDocument = InferSchemaType<typeof temoignageSchema>;

export const Temoignage = model("Temoignage", temoignageSchema);
