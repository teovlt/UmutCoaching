type Doc = Record<string, unknown>;

const isPlainObject = (value: unknown): value is Doc =>
  typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

/**
 * `{ about: { title: "A" } }` → `{ "about.title": "A" }`. Setting these paths
 * on a Mongoose document keeps the neighbours that were not sent, where
 * setting the nested object would empty them. Lists are replaced as a whole.
 */
export const flatten = (doc: Doc, prefix = ""): Doc =>
  Object.fromEntries(
    Object.entries(doc).flatMap(([key, value]) => {
      const path = `${prefix}${key}`;
      return isPlainObject(value) ? Object.entries(flatten(value, `${path}.`)) : [[path, value]];
    }),
  );
