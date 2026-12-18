import { type InferSchemaType, Schema, model } from "mongoose";
import { roles } from "../utils/roles.js";

const userSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    // Accounts made before roles existed read as "admin" (Mongoose applies the default on load)
    role: { type: String, enum: roles, default: "admin", required: true },
    // Part of every token: raising it (password change) signs the account out everywhere
    sessionVersion: { type: Number, default: 0, select: false },
    // « Mot de passe oublié » : SHA-256 of the emailed token (never the token itself) and when it stops working
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.sessionVersion;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpires;
        return ret;
      },
    },
  },
);

export type UserDocument = InferSchemaType<typeof userSchema>;

export const User = model("User", userSchema);
