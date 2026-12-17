import { type InferSchemaType, Schema, model } from "mongoose";
import { displayFields, text, toJSON, translations } from "./shared.js";

// One of Umut's own videos, uploaded from /admin › Vidéos and shown on the
// home page (docs/05-decisions.md D30). The file is compressed by the API on
// upload (MP4 with its sound + a poster image, see routes/upload.routes.ts).
const videoSchema = new Schema(
  {
    // Short French description: list title in /admin, accessible name on the site
    title: { type: String, required: true, trim: true },
    file: {
      url: { type: String, default: "", trim: true },
      poster: { type: String, default: "", trim: true },
      width: { type: Number, default: 0 },
      height: { type: Number, default: 0 },
      // Has a sound track: the site shows a sound button (videos uploaded
      // before 18/12/2026 were made silent and keep false)
      audio: { type: Boolean, default: false },
    },
    // Optional link to the same video on Instagram or TikTok
    link: { type: String, default: "", trim: true },
    ...translations(() => ({ title: text() })),
    ...displayFields,
  },
  { timestamps: true, toJSON },
);

export type VideoDocument = InferSchemaType<typeof videoSchema>;

export const Video = model("Video", videoSchema);
