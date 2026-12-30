// /admin/nouveau-mot-de-passe: the page of the emailed link.
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/roles";
import { LOGIN_PATH, api, clearToken, errorText } from "./api";
import { clearError, showError } from "./feedback";

export const startResetPassword = () => {
  const form = document.querySelector<HTMLFormElement>("[data-reset]") as HTMLFormElement;
  const error = form.querySelector<HTMLElement>("[data-error]") as HTMLElement;
  const token = new URLSearchParams(location.search).get("token") ?? "";
  // The token stays out of the address bar (and of the history) once read
  history.replaceState(null, "", location.pathname);

  if (!token) showError(error, "ce lien n’est pas complet. Demandez-en un nouveau.");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError(error);
    if (!form.reportValidity()) return;
    const password = String(new FormData(form).get("password") ?? "");
    if (password.length < MIN_PASSWORD_LENGTH) {
      showError(error, `le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
      return;
    }
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      await api("/auth/reset-password", { method: "POST", json: { token, password } });
      clearToken();
      location.replace(`${LOGIN_PATH}?reset=1`);
    } catch (err) {
      showError(error, errorText(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });
};
