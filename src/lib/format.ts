// Display helpers shared by the public pages, in the page's language.
import { isPlaceholder } from "@/data/site";
import { type Lang, languages } from "@/i18n/config";
import { ui } from "@/i18n/ui";
import type { Legal, Programme } from "./types";

const NBSP = "\u00a0";

/** "en salle · 45–75 min" */
export const programmeMeta = (p: Pick<Programme, "format" | "duration">, lang: Lang): string =>
  [ui[lang].formats[p.format], p.duration].filter(Boolean).join(" · ");

export type PriceParts =
  { kind: "amount"; amount: string; currency: string; unit: string } | { kind: "label"; text: string } | { kind: "unknown" };

/** A programme's price split for display: big figure, currency and unit apart */
export const priceParts = (p: Pick<Programme, "priceFrom" | "priceUnit" | "priceLabel" | "currency">, lang: Lang): PriceParts => {
  if (p.priceLabel) return { kind: "label", text: p.priceLabel };
  if (p.priceFrom === undefined || p.priceFrom === null) return { kind: "unknown" };
  return {
    kind: "amount",
    amount: new Intl.NumberFormat(languages[lang].intl, { maximumFractionDigits: 2 }).format(p.priceFrom),
    currency: p.currency === "EUR" ? "€" : p.currency,
    unit: p.priceUnit,
  };
};

/** "dès 90 € séance", "sur devis", or "" when no price is set (prices are optional, D31) */
export const priceText = (p: Pick<Programme, "priceFrom" | "priceUnit" | "priceLabel" | "currency">, lang: Lang): string => {
  const parts = priceParts(p, lang);
  const { from } = ui[lang].price;
  if (parts.kind === "label") return parts.text;
  if (parts.kind === "unknown") return "";
  return `${from}${NBSP}${parts.amount}${NBSP}${parts.currency}${parts.unit ? `${NBSP}${parts.unit}` : ""}`;
};

/** Conditions of the offers, then the VAT mention once it is set in /admin */
export const pricingConditions = (s: { pricingTerms: string[]; legal: Pick<Legal, "vat"> }): string[] => [
  ...s.pricingTerms,
  ...(isPlaceholder(s.legal.vat) ? [] : [s.legal.vat]),
];

/** WhatsApp link for a French phone number ("06 31…" → "https://wa.me/33631…"), or undefined.
 *  With `text`, the chat opens with that message already typed (audit D3). */
export const whatsappHref = (phone: string, text?: string): string | undefined => {
  if (isPlaceholder(phone)) return undefined;
  const digits = phone.replace(/[^\d+]/g, "").replace(/^\+/, "").replace(/^0/, "33");
  if (!digits) return undefined;
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
};

/** Non-breaking hyphen before a French inverted pronoun, so a title never
 *  breaks as « Pourquoi suis- / je… » ("suis-je", "peut-on", "dit-il"…) */
export const keepHyphens = (text: string): string =>
  text.replace(/-(?=(?:t-)?(?:je|tu|il|elle|on|nous|vous|ils|elles|ce)\b)/gi, "\u2011");
