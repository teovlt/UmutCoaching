// Alone in its file: the address is read once, when the module loads
import assert from "node:assert/strict";
import { test } from "node:test";

test("the API's address comes from API_URL", async (t) => {
  process.env.API_URL = "http://api:4000/";
  const fetched = t.mock.method(globalThis, "fetch", async () => Response.json([]));
  const { getFaqs } = await import("../src/lib/api.ts");
  await getFaqs();
  assert.equal(fetched.mock.calls[0]?.arguments[0], "http://api:4000/api/faqs");
});
