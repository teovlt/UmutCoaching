import { type InferSchemaType, Schema, model } from "mongoose";
import { toJSON } from "./shared.js";

// A request sent from the contact form on /reserver, read in /admin
const messageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    goal: { type: String, default: "", trim: true, maxlength: 120 },
    // Optional since the form asks for a goal first (audit D5)
    message: { type: String, default: "", trim: true, maxlength: 5000 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON },
);

// Kept 3 years at most, as said on /confidentialite (D52): MongoDB deletes
// older messages by itself
const THREE_YEARS_S = 3 * 365 * 24 * 60 * 60;
messageSchema.index({ createdAt: 1 }, { expireAfterSeconds: THREE_YEARS_S });

export type MessageDocument = InferSchemaType<typeof messageSchema>;

export const Message = model("Message", messageSchema);
