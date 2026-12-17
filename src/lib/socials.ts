// Social networks set in /admin › Infos du site: which network a link is,
// its glyph and its handle. Shared by ui/SocialLinks.astro (D37) and
// ui/SocialsCard.astro (D43).

export type Network = "instagram" | "tiktok" | "youtube" | "facebook" | "linkedin" | "whatsapp" | "x" | "web";

/** The network, recognised from the label or the URL; unknown = "web" */
export const detectNetwork = (label: string, url: string): Network => {
  const text = `${label} ${url}`.toLowerCase();
  if (text.includes("instagram")) return "instagram";
  if (text.includes("tiktok")) return "tiktok";
  if (text.includes("youtu")) return "youtube";
  if (text.includes("facebook") || text.includes("fb.com")) return "facebook";
  if (text.includes("linkedin")) return "linkedin";
  if (text.includes("whatsapp") || text.includes("wa.me")) return "whatsapp";
  if (/\btwitter\b|x\.com/.test(text)) return "x";
  return "web";
};

/** Inner SVG of each glyph: 24 × 24, stroke = currentColor, 2 px */
export const networkGlyphs: Record<Network, string> = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.4 4.6 5 5"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  facebook: '<path d="M15 3h-2a4 4 0 0 0-4 4v14"/><path d="M6 11h8"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 10v7M8 7v.01M12 17v-7M12 13.5a2.5 2.5 0 0 1 5 0V17"/>',
  whatsapp: '<path d="M4 20l1.3-3.9A8.5 8.5 0 1 1 8 18.8z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>',
  x: '<path d="M4 4l16 16M20 4 4 20"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
};

/** "@umut.coachsportif" from instagram.com/umut.coachsportif or tiktok.com/@umut.coachsportif; "" if none */
export const networkHandle = (url: string): string => {
  try {
    const first = new URL(url).pathname.split("/").filter(Boolean)[0] ?? "";
    return first ? `@${first.replace(/^@/, "")}` : "";
  } catch {
    return "";
  }
};
