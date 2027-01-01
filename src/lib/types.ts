// Shapes returned by the API (server/src/models). Keep in sync with the
// Mongoose schemas.

import type { Lang } from "@/i18n/config";

export type Image = { url: string; alt: string };

/** A photo with its framing (D60), read with src/lib/crop.ts: zoom 1 to 3, x and y 0 to 100 */
export type CroppedImage = Image & { zoom?: number; x?: number; y?: number };

/** English and Turkish versions of a document's texts, edited in /admin;
 *  an empty field falls back to the French one */
export type Translations<T> = Partial<Record<Exclude<Lang, "fr">, Partial<T>>>;

type ProgrammeTexts = Pick<Programme, "title" | "summary" | "audience" | "duration" | "priceUnit" | "priceLabel" | "includes" | "steps">;

export type ProgrammeFormat = "salle" | "en-ligne" | "hybride";
export type ProgrammeStatus = "new" | "available" | "few" | "full" | "";

export type Programme = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  audience: string;
  format: ProgrammeFormat;
  duration: string;
  priceFrom?: number;
  priceUnit: string;
  priceLabel: string;
  currency: "CHF" | "EUR";
  includes: string[];
  steps: { label: string; text: string }[];
  featured: boolean;
  status: ProgrammeStatus;
  image: Image;
  visible: boolean;
  order: number;
  updatedAt?: string;
  i18n?: Translations<ProgrammeTexts>;
};

export type Faq = {
  id: string;
  question: string;
  answer: string;
  pages: string[];
  order: number;
  i18n?: Translations<Pick<Faq, "question" | "answer">>;
};

export type Temoignage = {
  id: string;
  name: string;
  context: string;
  quote: string;
  metric: string;
  /** One photo or a before / after pair (D51); read them with reviewPhotos() */
  photoMode?: "photo" | "avant-apres";
  photo: Image;
  before?: CroppedImage;
  after?: CroppedImage;
  /** The client's rating, 1 to 5 (D35); null = no stars */
  rating?: number | null;
  /** Shown in the home page hero (D35) */
  hero?: boolean;
  order: number;
};

export type Video = {
  id: string;
  title: string;
  file: { url: string; poster: string; width: number; height: number; audio?: boolean };
  link: string;
  order: number;
  i18n?: Translations<{ title: string }>;
};

/** Every fixed photo of the site, editable in /admin › Photos (D40) */
export type SitePhotos = {
  hero: Image;
  about: Image;
  faq: Image;
  methode: Image;
  bannerAbout: Image;
  bannerServices: Image;
  bannerMethod: Image;
  bannerBooking: Image;
};

/** One photo of the home page gallery (D40) */
export type GalleryPhoto = {
  id: string;
  image: Image;
  order: number;
  i18n?: Translations<{ alt: string }>;
};

export type Metric = { value: string; unit: string; label: string };

export type ApiSettings = {
  city: string;
  country: string;
  currency: "CHF" | "EUR";
  gym: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  bookingUrl: string;
  socials: { label: string; url: string }[];
  metrics: Metric[];
  about: { title: string; text: string; tags: string[] };
  photos: SitePhotos;
  pricingTerms: string[];
  legal: Legal;
  i18n?: Translations<{
    hours: string;
    aboutTitle: string;
    aboutText: string;
    aboutTags: string[];
    pricingTerms: string[];
    metrics: Metric[];
  }>;
};

export type Legal = {
  name: string;
  status: string;
  siret: string;
  address: string;
  vat: string;
  qualification: string;
  insurance: string;
  host: string;
};
