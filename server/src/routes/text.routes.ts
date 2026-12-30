import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { PageText, getPageTexts } from "../models/PageText.js";
import { isTextPage, readPageTexts } from "../utils/pageTexts.js";

// Texts of the public pages (/admin › Textes, D56)
export const textRouter = Router();

textRouter.get("/", async (_req, res) => {
  res.json(await getPageTexts());
});

// Both kinds of accounts edit the texts: the client and the developer
textRouter.put("/:page", requireAuth, requireRole(["admin", "dev"]), async (req, res) => {
  const { page } = req.params;
  if (!isTextPage(page)) throw new HttpError(404, "Not found");
  const texts = readPageTexts(req.body);
  await PageText.updateOne({ page }, { $set: texts }, { upsert: true });
  res.json(texts);
});
