// Photos of a client review (D51): none, one photo, or a before / after pair.
import type { CroppedImage, Image, Temoignage } from "./types";

export type ReviewPhotos = { kind: "single"; photo: Image } | { kind: "pair"; before: CroppedImage; after: CroppedImage };

/** What to show for a review; null without photo, or with half a pair */
export const reviewPhotos = (review: Partial<Pick<Temoignage, "photoMode" | "photo" | "before" | "after">>): ReviewPhotos | null => {
  const { photoMode, photo, before, after } = review;
  if (photoMode === "avant-apres") return before?.url && after?.url ? { kind: "pair", before, after } : null;
  return photo?.url ? { kind: "single", photo } : null;
};

/** A review too long for the large quote styles: shown whole, in body text (D58) */
export const isLongQuote = (quote: string): boolean => quote.length > 180;
