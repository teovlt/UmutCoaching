// /admin/comptes: accounts, my details, my password.
import { adminIconSvg } from "@/components/admin/icons";
import { type AdminUser, MIN_PASSWORD_LENGTH, canManageRole, isDev, roleLabels } from "@/lib/admin/roles";
import { api, currentUser, errorText, requireLogin, setToken } from "./api";
import { clearError, confirmAction, showError, toast } from "./feedback";

export const startAccounts = () => {
  requireLogin();

  const list = document.querySelector<HTMLUListElement>("[data-accounts]") as HTMLUListElement;
  const status = document.querySelector<HTMLElement>("[data-status]") as HTMLElement;
  const passwordForm = document.querySelector<HTMLFormElement>("[data-password-form]") as HTMLFormElement;
  const createForm = document.querySelector<HTMLFormElement>("[data-create-form]") as HTMLFormElement;

  let me: AdminUser | undefined;
  let users: AdminUser[] = [];

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const render = () => {
    list.replaceChildren();
    for (const user of users) {
      const li = el("li", "admin-row");
      const avatar = el("span", "admin-row__position", user.username.charAt(0).toUpperCase());
      avatar.setAttribute("aria-hidden", "true");

      const text = el("div", "admin-row__text");
      const meta = el("p", "admin-row__meta");
      meta.append(el("span", `admin-chip${isDev(user.role) ? " admin-chip--hidden" : ""}`, roleLabels[user.role]));
      if (user.id === me?.id) meta.append(el("span", "admin-chip admin-chip--online", "C’est vous"));
      text.append(el("h3", "admin-row__title", user.username), el("p", "admin-help", user.email), meta);
      li.append(avatar, text);

      if (me && user.id !== me.id && canManageRole(me.role, user.role)) {
        const actions = el("div", "admin-row__actions");
        const remove = el("button", "admin-btn admin-btn--danger-soft");
        remove.type = "button";
        remove.innerHTML = adminIconSvg("trash");
        remove.append("Supprimer");
        remove.setAttribute("aria-label", `Supprimer le compte de ${user.username}`);
        remove.addEventListener("click", () => removeUser(user));
        actions.append(remove);
        li.append(actions);
      }
      list.append(li);
    }
    status.textContent = `${users.length} compte${users.length > 1 ? "s" : ""}.`;
  };

  const removeUser = async (user: AdminUser) => {
    const sure = await confirmAction({
      title: `Supprimer le compte de ${user.username} ?`,
      text: "Cette personne ne pourra plus se connecter. Rien d’autre n’est effacé : le contenu du site reste tel quel.",
      confirm: "Oui, supprimer",
    });
    if (!sure) return;
    try {
      await api(`/users/${user.id}`, { method: "DELETE" });
      users = users.filter((u) => u.id !== user.id);
      render();
      status.tabIndex = -1;
      status.focus();
      toast("success", "Compte supprimé ✓");
    } catch (err) {
      toast("error", `Oups, ça n’a pas marché : ${errorText(err)}`);
    }
  };

  const submitting = (form: HTMLFormElement, busy: boolean) => {
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (button) button.disabled = busy;
  };

  const meForm = document.querySelector<HTMLFormElement>("[data-me-form]") as HTMLFormElement;
  const fillMe = (user: AdminUser) => {
    (meForm.elements.namedItem("username") as HTMLInputElement).value = user.username;
    (meForm.elements.namedItem("email") as HTMLInputElement).value = user.email;
  };

  meForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = meForm.querySelector<HTMLElement>("[data-error]") as HTMLElement;
    clearError(error);
    if (!meForm.reportValidity()) return;
    const data = new FormData(meForm);
    submitting(meForm, true);
    try {
      const updated = await api<AdminUser>("/users/me", {
        method: "PUT",
        json: { username: data.get("username"), email: data.get("email"), currentPassword: data.get("currentPassword") },
      });
      me = updated;
      users = users.map((u) => (u.id === updated.id ? updated : u));
      render();
      (meForm.elements.namedItem("currentPassword") as HTMLInputElement).value = "";
      toast("success", "Vos infos sont enregistrées ✓");
    } catch (err) {
      showError(error, errorText(err));
    } finally {
      submitting(meForm, false);
    }
  });

  passwordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = passwordForm.querySelector<HTMLElement>("[data-error]") as HTMLElement;
    clearError(error);
    if (!passwordForm.reportValidity()) return;
    const data = new FormData(passwordForm);
    const newPassword = data.get("newPassword") as string;
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      showError(error, `le nouveau mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
      return;
    }
    submitting(passwordForm, true);
    try {
      const { token } = await api<{ token: string }>("/users/me/password", {
        method: "PUT",
        json: { currentPassword: data.get("currentPassword"), newPassword },
      });
      // The old token is now refused: keep this tab signed in with the new one
      setToken(token);
      passwordForm.reset();
      toast("success", "Mot de passe changé ✓");
    } catch (err) {
      showError(error, errorText(err));
    } finally {
      submitting(passwordForm, false);
    }
  });

  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = createForm.querySelector<HTMLElement>("[data-error]") as HTMLElement;
    clearError(error);
    if (!createForm.reportValidity()) return;
    const data = new FormData(createForm);
    const password = data.get("password") as string;
    if (password.length < MIN_PASSWORD_LENGTH) {
      showError(error, `le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
      return;
    }
    submitting(createForm, true);
    try {
      const user = await api<AdminUser>("/users", {
        method: "POST",
        json: {
          username: data.get("username"),
          email: data.get("email"),
          password,
          role: isDev(me?.role) ? data.get("role") : "admin",
        },
      });
      users = [...users, user];
      render();
      createForm.reset();
      toast("success", `Compte de ${user.username} créé ✓ Envoyez-lui son mot de passe en privé.`);
    } catch (err) {
      showError(error, errorText(err));
    } finally {
      submitting(createForm, false);
    }
  });

  Promise.all([currentUser(), api<AdminUser[]>("/users")])
    .then(([user, all]) => {
      me = user;
      users = all;
      const roleField = document.querySelector<HTMLElement>("[data-role-field]");
      if (roleField) roleField.hidden = !isDev(me.role);
      fillMe(user);
      render();
      // The list pushes the forms down: go back to the one asked for (documentation shortcuts)
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    })
    .catch((err) => {
      status.textContent = "";
      toast("error", `Oups, les comptes n’ont pas pu être chargés : ${errorText(err)}`);
    });
};
