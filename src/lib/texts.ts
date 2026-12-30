// Texts of the public pages: the starting ones (src/i18n/pages.ts) with the
// changes made in /admin › Textes laid over them (D49). Pure functions, used
// by the site, by /admin and by the tests.

export type TextValue = string | readonly string[];
export type Texts = Record<string, TextValue>;

const isEmpty = (value: unknown) => (Array.isArray(value) ? value.length === 0 : typeof value !== "string" || value.trim() === "");

/** The texts to show: a changed one replaces the starting one of the same
 *  name; empty, unknown or malformed changes are ignored */
export const resolveTexts = <T extends Texts>(start: T, changed: unknown): T => {
  const changes = (changed && typeof changed === "object" ? changed : {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(start).map(([key, text]) => {
      const value = Object.hasOwn(changes, key) ? changes[key] : undefined;
      const sameKind = Array.isArray(text)
        ? Array.isArray(value) && value.every((item) => typeof item === "string")
        : typeof value === "string";
      return [key, sameKind && !isEmpty(value) ? value : text];
    }),
  ) as T;
};

/** What has to be stored: only the texts that differ from the starting ones,
 *  so a later correction of a starting text still reaches the site */
export const changedTexts = (start: Texts, values: unknown): Texts => {
  const texts = resolveTexts(start, values);
  return Object.fromEntries(Object.entries(texts).filter(([key, text]) => JSON.stringify(text) !== JSON.stringify(start[key])));
};

/** Puts the area served in a text: "en salle ({zone})" → "en salle (Genève)" */
export const withZone = (text: string, zone: string) => text.replaceAll("{zone}", () => zone);
