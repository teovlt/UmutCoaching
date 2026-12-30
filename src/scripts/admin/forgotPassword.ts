// /admin/mot-de-passe-oublie.
import { api, errorText } from "./api";
import { clearError, showError } from "./feedback";

export const startForgotPassword = () => {
  const form = document.querySelector<HTMLFormElement>("[data-forgot]") as HTMLFormElement;
  const error = form.querySelector<HTMLElement>("[data-error]") as HTMLElement;
  const sent = document.querySelector<HTMLElement>("[data-sent]") as HTMLElement;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError(error);
    if (!form.reportValidity()) return;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      await api("/auth/forgot-password", { method: "POST", json: { email: new FormData(form).get("email") } });
      form.hidden = true;
      sent.hidden = false;
      sent.tabIndex = -1;
      sent.focus();
    } catch (err) {
      showError(error, errorText(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });
};
