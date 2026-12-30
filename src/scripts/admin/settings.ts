// Settings screens of /admin (SettingsEditor.astro): infos, legal, photos.
import { type SettingsSection, settingsFields } from "@/lib/admin/schemas";
import { api, errorText, requireLogin } from "./api";
import { clearError, showError, toast } from "./feedback";
import { fillForm, goToField, readForm, setupImages } from "./form";

export const startSettings = () => {
  requireLogin();

  for (const root of document.querySelectorAll<HTMLElement>("[data-settings]")) {
    const fields = settingsFields[root.dataset.settings as SettingsSection];
    const form = root.querySelector<HTMLFormElement>("[data-form]") as HTMLFormElement;
    const status = root.querySelector<HTMLElement>("[data-status]") as HTMLElement;
    const error = root.querySelector<HTMLElement>("[data-form-error]") as HTMLElement;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    setupImages(form);

    api<Record<string, unknown>>("/settings")
      .then((settings) => {
        fillForm(form, fields, settings);
        status.textContent = "Modifiez ce que vous voulez, puis cliquez sur « Enregistrer ».";
        goToField(form);
      })
      .catch((err) => {
        status.textContent = "";
        showError(error, `impossible de charger vos informations. ${errorText(err)}`);
      });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearError(error);
      if (!form.reportValidity()) return;
      status.textContent = "Enregistrement en cours…";
      if (submit) submit.disabled = true;
      try {
        const settings = await api<Record<string, unknown>>("/settings", { method: "PUT", json: readForm(form, fields) });
        fillForm(form, fields, settings);
        status.textContent = "C’est enregistré, c’est en ligne ✓";
        toast("success", "C’est enregistré, c’est en ligne ✓");
      } catch (err) {
        status.textContent = "";
        showError(error, errorText(err));
        error.scrollIntoView({ block: "center" });
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }
};
