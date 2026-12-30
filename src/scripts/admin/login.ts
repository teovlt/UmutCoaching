// /admin/connexion.
import { LOGIN_PATH, api, errorText, getToken, setToken } from "./api";
import { clearError, showError } from "./feedback";

export const startLogin = () => {
  // Only paths inside /admin, so the link can't send the user elsewhere
  const next = () => {
    const target = new URLSearchParams(location.search).get("next") ?? "";
    return /^\/admin(\/[a-z-]+)*\/?$/.test(target) && !target.startsWith(LOGIN_PATH) ? target : "/admin";
  };

  if (getToken()) location.replace(next());

  // Back from /admin/nouveau-mot-de-passe
  if (new URLSearchParams(location.search).has("reset")) {
    document.querySelector<HTMLElement>("[data-reset-done]")?.removeAttribute("hidden");
  }

  const form = document.querySelector<HTMLFormElement>("[data-login]") as HTMLFormElement;
  const error = form.querySelector<HTMLElement>("[data-error]") as HTMLElement;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError(error);
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      const { token } = await api<{ token: string }>("/auth/login", {
        method: "POST",
        json: { identifier: data.get("identifier"), password: data.get("password") },
      });
      setToken(token);
      location.replace(next());
    } catch (err) {
      showError(error, errorText(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });
};
