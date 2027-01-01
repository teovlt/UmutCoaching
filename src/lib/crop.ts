// Framing of a before / after photo (D60), set in /admin: the file is never
// changed, only the part of it shown in the frame. Same point for the position
// and the zoom origin, so x and y always span the whole photo and the frame
// never shows an empty edge. Used by the site and by the /admin previews.
import type { CroppedImage } from "./types";

export const ZOOM_MAX = 3;
/** Whole width, a little above the middle: faces stay in the frame */
export const defaultCrop = { zoom: 1, x: 50, y: 25 };

export const cropKeys = ["zoom", "x", "y"] as const;
export type Crop = typeof defaultCrop;

const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

/** The framing of a photo, complete and within limits (older reviews have none) */
export const cropOf = (image: Partial<CroppedImage>): Crop => ({
  zoom: clamp(image.zoom, 1, ZOOM_MAX, defaultCrop.zoom),
  x: clamp(image.x, 0, 100, defaultCrop.x),
  y: clamp(image.y, 0, 100, defaultCrop.y),
});

/** Inline style of an image that fills its frame with object-fit: cover */
export const cropStyle = (image: Partial<CroppedImage>): string => {
  const { zoom, x, y } = cropOf(image);
  return `object-position: ${x}% ${y}%; transform-origin: ${x}% ${y}%; transform: scale(${zoom})`;
};
