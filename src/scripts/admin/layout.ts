// What every /admin screen shares (AdminLayout.astro).
import { LOGIN_PATH, api, clearToken, currentUser, getToken } from "./api";
import { setupTips } from "./tips";

export const startAdminLayout = () => {
  setupTips();

  document.querySelector("[data-logout]")?.addEventListener("click", () => {
    clearToken();
    location.assign(LOGIN_PATH);
  });

  // ---- Mobile menu: « Menu » opens the sidebar over the page. Escape closes
  // it, Tab stays inside while it is open, aria-expanded tells its state.
  const button = document.querySelector<HTMLButtonElement>("[data-menu-button]");
  const sidebar = document.querySelector<HTMLElement>("[data-sidebar]");
  const mobile = window.matchMedia("(max-width: 63.99rem)");

  const setOpen = (open: boolean, returnFocus = true) => {
    if (!button || !sidebar) return;
    button.setAttribute("aria-expanded", String(open));
    sidebar.toggleAttribute("data-open", open);
    document.body.classList.toggle("admin--menu-open", open);
    button.querySelector<HTMLElement>("[data-menu-open-icon]")?.toggleAttribute("hidden", open);
    button.querySelector<HTMLElement>("[data-menu-close-icon]")?.toggleAttribute("hidden", !open);
    if (open) sidebar.querySelector<HTMLElement>("a, button")?.focus();
    else if (returnFocus) button.focus();
  };

  button?.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));

  document.addEventListener("keydown", (event) => {
    if (!button || !sidebar || button.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key !== "Tab") return;
    const focusables = [button, ...sidebar.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
    const first = focusables[0] as HTMLElement;
    const last = focusables[focusables.length - 1] as HTMLElement;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // Back to a wide screen: the sidebar is always there, the menu state resets
  mobile.addEventListener("change", () => setOpen(false, false));

  // ---- Unread messages badge. The Messages screen sends « admin:unread »
  // after each change, so the number stays right without reloading.
  const showUnread = (count: number) => {
    const badge = document.querySelector<HTMLElement>("[data-unread-badge]");
    const number = document.querySelector<HTMLElement>("[data-unread-count]");
    if (!badge || !number) return;
    number.textContent = String(count);
    badge.hidden = count === 0;
  };
  document.addEventListener("admin:unread", (event) => showUnread((event as CustomEvent<number>).detail));

  // ---- Technical screens (Sauvegardes…) are listed for dev accounts only
  if (getToken() && sidebar) {
    currentUser()
      .then((user) => {
        if (user.role !== "dev") return;
        for (const item of document.querySelectorAll<HTMLElement>("[data-dev-only]")) item.hidden = false;
      })
      .catch(() => {
        // Hidden is the safe default; a 401 already sends back to the login
      });
  }

  if (getToken() && sidebar) {
    api<{ read: boolean }[]>("/messages")
      .then((messages) => {
        const count = messages.filter((m) => !m.read).length;
        showUnread(count);
        document.dispatchEvent(new CustomEvent("admin:unread-loaded", { detail: count }));
      })
      .catch(() => {
        // The badge is a bonus: the page itself reports any problem
      });
  }
};
