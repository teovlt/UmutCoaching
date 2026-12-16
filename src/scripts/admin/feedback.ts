// Feedback of /admin in plain words: toasts (« C'est enregistré ✓ »), error
// boxes (« Oups, ça n'a pas marché : … ») and a confirmation window for
// deletions. Text is only ever set through textContent.
import { type AdminIconName, adminIconSvg } from "@/components/admin/icons";

type Kind = "success" | "error" | "info";

const icons: Record<Kind, AdminIconName> = { success: "check", error: "alert", info: "info" };

const region = (): HTMLElement => {
  let box = document.querySelector<HTMLElement>("[data-toasts]");
  if (!box) {
    box = document.createElement("div");
    box.dataset.toasts = "";
    box.className = "admin-toasts";
    box.setAttribute("aria-live", "polite");
    document.body.append(box);
  }
  return box;
};

/**
 * Small message at the bottom of the screen. Successes leave by themselves
 * after a few seconds; errors stay until closed. Screen readers hear it
 * through the live region of AdminLayout.
 */
export const toast = (kind: Kind, text: string) => {
  const item = document.createElement("div");
  item.className = `admin-toast admin-toast--${kind}`;
  // Errors interrupt the screen reader; the rest is read by the polite region
  if (kind === "error") item.setAttribute("role", "alert");
  item.innerHTML = adminIconSvg(icons[kind]);
  const message = document.createElement("p");
  message.textContent = text;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "admin-toast__close";
  close.setAttribute("aria-label", "Fermer ce message");
  close.innerHTML = adminIconSvg("close");
  close.addEventListener("click", () => item.remove());
  item.append(message, close);
  region().append(item);
  if (kind !== "error") window.setTimeout(() => item.remove(), 6000);
};

/** Fills an error box (role="alert") with an icon and a friendly sentence */
export const showError = (box: HTMLElement, text: string) => {
  box.innerHTML = adminIconSvg("alert");
  const message = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = "Oups, ça n’a pas marché : ";
  message.append(strong, text);
  box.append(message);
};

export const clearError = (box: HTMLElement) => box.replaceChildren();

/**
 * Asks before something that can't be undone, in a native <dialog> (focus
 * stays inside, Escape = « Non »). Resolves true only on the red button.
 */
export const confirmAction = (options: { title: string; text: string; confirm: string; cancel?: string }): Promise<boolean> =>
  new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "admin-dialog admin-dialog--small";
    dialog.setAttribute("aria-labelledby", "admin-confirm-title");
    dialog.setAttribute("aria-describedby", "admin-confirm-text");

    const body = document.createElement("div");
    body.className = "admin-confirm";
    const bubble = document.createElement("span");
    bubble.className = "admin-bubble admin-bubble--xl admin-bubble--danger";
    bubble.innerHTML = adminIconSvg("trash", "admin-icon admin-icon--lg");
    const title = document.createElement("h2");
    title.id = "admin-confirm-title";
    title.className = "admin-dialog__title";
    title.textContent = options.title;
    const text = document.createElement("p");
    text.id = "admin-confirm-text";
    text.className = "admin-confirm__text";
    text.textContent = options.text;

    const buttons = document.createElement("div");
    buttons.className = "admin-dialog__buttons";
    const no = document.createElement("button");
    no.type = "button";
    no.className = "admin-btn admin-btn--secondary admin-btn--lg";
    no.textContent = options.cancel ?? "Non, garder";
    const yes = document.createElement("button");
    yes.type = "button";
    yes.className = "admin-btn admin-btn--danger admin-btn--lg";
    yes.innerHTML = adminIconSvg("trash");
    yes.append(options.confirm);
    buttons.append(no, yes);

    body.append(bubble, title, text, buttons);
    dialog.append(body);
    document.body.append(dialog);

    let answer = false;
    no.addEventListener("click", () => dialog.close());
    yes.addEventListener("click", () => {
      answer = true;
      dialog.close();
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(answer);
    });
    dialog.showModal();
    // The safe choice gets the keyboard first
    no.focus();
  });
