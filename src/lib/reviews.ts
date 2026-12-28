// Photos of a client review (D51): none, one photo, or a before / after pair.
import type { Image, Temoignage } from "./types";

export type ReviewPhotos = { kind: "single"; photo: Image } | { kind: "pair"; before: Image; after: Image };

/** What to show for a review; null without photo, or with half a pair */
export const reviewPhotos = (review: Partial<Pick<Temoignage, "photoMode" | "photo" | "before" | "after">>): ReviewPhotos | null => {
  const { photoMode, photo, before, after } = review;
  if (photoMode === "avant-apres") return before?.url && after?.url ? { kind: "pair", before, after } : null;
  return photo?.url ? { kind: "single", photo } : null;
};
