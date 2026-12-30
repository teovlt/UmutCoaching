// /admin/messages: the requests of the contact form.
import { adminIconSvg } from "@/components/admin/icons";
import { api, errorText, requireLogin } from "./api";
import { confirmAction, toast } from "./feedback";

export const startMessages = () => {
  requireLogin();

  type Message = {
    id: string;
    name: string;
    email: string;
    phone: string;
    goal: string;
    message: string;
    read: boolean;
    createdAt: string;
  };

  const list = document.querySelector<HTMLOListElement>("[data-messages]") as HTMLOListElement;
  const status = document.querySelector<HTMLElement>("[data-status]") as HTMLElement;
  let messages: Message[] = [];

  const summary = () => {
    const unread = messages.filter((m) => !m.read).length;
    status.textContent = messages.length
      ? `${messages.length} message${messages.length > 1 ? "s" : ""}, dont ${unread} nouveau${unread > 1 ? "x" : ""}.`
      : "";
    // Keeps the badge of the menu in step
    document.dispatchEvent(new CustomEvent("admin:unread", { detail: unread }));
  };

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const button = (label: string, accessibleName: string, icon: Parameters<typeof adminIconSvg>[0], variant: string) => {
    const b = el("button", `admin-btn admin-btn--${variant}`);
    b.type = "button";
    b.innerHTML = adminIconSvg(icon);
    b.append(label);
    b.setAttribute("aria-label", accessibleName);
    return b;
  };

  const contactLink = (href: string, text: string, icon: Parameters<typeof adminIconSvg>[0]) => {
    const a = el("a", "admin-contact");
    a.href = href;
    a.innerHTML = adminIconSvg(icon);
    a.append(text);
    return a;
  };

  // The list is redrawn after each change: put the keyboard back on the
  // message's "Marquer lu" button, or on the status line if it is gone
  const focusMessage = (id: string | undefined) => {
    const target = id ? list.querySelector<HTMLElement>(`li[data-id="${CSS.escape(id)}"] [data-action="toggle"]`) : null;
    if (target) target.focus();
    else {
      status.tabIndex = -1;
      status.focus();
    }
  };

  const render = () => {
    list.replaceChildren();
    if (messages.length === 0) {
      const empty = el("li", "admin-empty");
      empty.innerHTML = adminIconSvg("inbox", "admin-icon admin-icon--lg");
      empty.append(
        el(
          "p",
          "",
          "Aucun message pour l’instant. Quand quelqu’un remplit le formulaire « Réserver » de votre site, sa demande arrive ici.",
        ),
      );
      list.append(empty);
    }
    for (const m of messages) {
      const li = el("li", `admin-message${m.read ? "" : " is-unread"}`);
      li.dataset.id = m.id;
      const date = new Date(m.createdAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });

      const head = el("div", "admin-message__head");
      if (!m.read) head.append(el("span", "admin-chip admin-chip--new", "Nouveau"));
      head.append(el("p", "admin-message__name", m.name), el("p", "admin-message__date", `reçu le ${date}`));

      const contact = el("div", "admin-message__contact");
      contact.append(contactLink(`mailto:${m.email}`, m.email, "mail"));
      if (m.phone) contact.append(contactLink(`tel:${m.phone.replace(/[^+\d]/g, "")}`, m.phone, "phone"));

      const body = el("div", "admin-message__body");
      if (m.goal) body.append(el("p", "admin-message__goal", `Objectif : ${m.goal}`));
      body.append(el("p", "admin-message__text", m.message));

      const actions = el("div", "admin-message__actions");
      const toggleLabel = m.read ? "Marquer comme nouveau" : "Marquer comme lu";
      const toggle = button(toggleLabel, `${toggleLabel} : message de ${m.name}`, m.read ? "mail" : "check", "secondary");
      toggle.addEventListener("click", async () => {
        try {
          const updated = await api<Message>(`/messages/${m.id}`, { method: "PATCH", json: { read: !m.read } });
          messages = messages.map((x) => (x.id === m.id ? updated : x));
          render();
          focusMessage(m.id);
        } catch (err) {
          toast("error", `Oups, ça n’a pas marché : ${errorText(err)}`);
        }
      });
      const remove = button("Supprimer", `Supprimer le message de ${m.name}`, "trash", "danger-soft");
      remove.addEventListener("click", async () => {
        const sure = await confirmAction({
          title: `Supprimer le message de ${m.name} ?`,
          text: "Il sera effacé pour de bon, impossible de le récupérer. Pensez à noter ses coordonnées si vous devez encore lui répondre.",
          confirm: "Oui, supprimer",
        });
        if (!sure) return;
        try {
          await api(`/messages/${m.id}`, { method: "DELETE" });
          const index = messages.findIndex((x) => x.id === m.id);
          messages = messages.filter((x) => x.id !== m.id);
          render();
          focusMessage(messages[Math.min(index, messages.length - 1)]?.id);
          toast("success", "Message supprimé ✓");
        } catch (err) {
          toast("error", `Oups, ça n’a pas marché : ${errorText(err)}`);
        }
      });
      toggle.dataset.action = "toggle";
      actions.append(toggle, remove);

      li.append(head, contact, body, actions);
      list.append(li);
    }
    summary();
  };

  api<Message[]>("/messages")
    .then((data) => {
      messages = data;
      render();
    })
    .catch((err) => {
      status.textContent = "";
      toast("error", `Oups, les messages n’ont pas pu être chargés : ${errorText(err)}`);
    });
};
