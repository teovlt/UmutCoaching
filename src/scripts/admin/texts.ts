// /admin › Textes (TextsEditor.astro, D56).
import { type PageKey, pageTexts } from "@/i18n/pages";
import { aboutFields } from "@/lib/admin/schemas";
import { textFields } from "@/lib/admin/texts";
import { changedTexts, resolveTexts } from "@/lib/texts";
import { api, errorText, requireLogin } from "./api";
import { clearError, showError, toast } from "./feedback";
import { fillForm, goToField, readForm } from "./form";

export const startTexts = () => {
  requireLogin();

  const langs = ["fr", "en", "tr"] as const;
  type Changes = Partial<Record<(typeof langs)[number], unknown>>;

  for (const root of document.querySelectorAll<HTMLElement>("[data-texts]")) {
    const page = root.dataset.texts as PageKey;
    const start = pageTexts[page];
    const fields = textFields(page);
    const withAbout = page === "a-propos";
    const form = root.querySelector<HTMLFormElement>("[data-form]") as HTMLFormElement;
    const status = root.querySelector<HTMLElement>("[data-status]") as HTMLElement;
    const error = root.querySelector<HTMLElement>("[data-form-error]") as HTMLElement;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]') as HTMLButtonElement;
    let dirty = false;

    // An emptied field comes back with its starting text
    const fill = (changes: Changes | undefined) =>
      fillForm(form, fields, Object.fromEntries(langs.map((lang) => [lang, resolveTexts(start[lang], changes?.[lang])])));

    const load = async () => {
      const [texts, settings] = await Promise.all([
        api<Partial<Record<PageKey, Changes>>>("/texts"),
        withAbout ? api<Record<string, unknown>>("/settings") : undefined,
      ]);
      fill(texts[page]);
      if (settings) fillForm(form, aboutFields, settings);
      // Only now: saving a form that never loaded would undo every change
      submit.disabled = false;
      status.textContent = "Modifiez ce que vous voulez, puis cliquez sur « Enregistrer ».";
      goToField(form);
    };
    load().catch((err) => {
      status.textContent = "";
      showError(error, `impossible de charger vos textes. ${errorText(err)}`);
    });

    form.addEventListener("input", () => {
      dirty = true;
    });
    // Long texts: ask before losing them on a tab change or a closed page
    window.addEventListener("beforeunload", (event) => {
      if (dirty) event.preventDefault();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      clearError(error);
      status.textContent = "Enregistrement en cours…";
      submit.disabled = true;
      try {
        const values = readForm(form, fields) as Changes;
        const json = Object.fromEntries(langs.map((lang) => [lang, changedTexts(start[lang], values[lang])]));
        const settings = withAbout
          ? await api<Record<string, unknown>>("/settings", { method: "PUT", json: readForm(form, aboutFields) })
          : undefined;
        const saved = await api<Changes>(`/texts/${page}`, { method: "PUT", json });
        fill(saved);
        if (settings) fillForm(form, aboutFields, settings);
        dirty = false;
        status.textContent = "C’est enregistré, c’est en ligne ✓";
        toast("success", "C’est enregistré, c’est en ligne ✓");
      } catch (err) {
        status.textContent = "";
        showError(error, errorText(err));
        error.scrollIntoView({ block: "center" });
      } finally {
        submit.disabled = false;
      }
    });
  }
};
