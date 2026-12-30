// Welcome screen of /admin.
import { adminIconSvg } from "@/components/admin/icons";
import { api, currentUser, errorText, requireLogin } from "./api";

export const startHome = () => {
  requireLogin();

  // Greets the account that is signed in, not always "Umut" (audit E2)
  currentUser()
    .then(({ username }) => {
      const name = document.querySelector<HTMLElement>("[data-greet-name]");
      if (name && username) name.textContent = ` ${username.charAt(0).toUpperCase()}${username.slice(1)}`;
    })
    .catch(() => {
      // "Bonjour" alone is fine; a 401 already sends back to the login
    });

  type Item = { visible?: boolean; consent?: boolean; hero?: boolean; file?: { url?: string } };
  type Message = { id: string; name: string; goal?: string; message?: string; read: boolean; createdAt: string };
  type Settings = {
    phone?: string;
    email?: string;
    socials?: { url?: string }[];
    photos?: { hero?: { url?: string }; about?: { url?: string } };
    legal?: Record<string, string | undefined>;
  };

  const setText = (selector: string, text: string) => {
    const el = document.querySelector<HTMLElement>(selector);
    if (el) el.textContent = text;
  };
  const online = (items: Item[]) => items.filter((item) => item.visible !== false);

  // Each line of « Votre site est-il prêt ? »: done or not, where to fix it
  type Check = { label: string; detail?: string | undefined; done: boolean; href: string };
  const renderChecks = (checks: Check[]) => {
    const list = document.querySelector<HTMLElement>("[data-ready-list]");
    if (!list) return;
    const done = checks.filter((c) => c.done).length;
    setText("[data-ready-count]", `${done} sur ${checks.length}`);
    const bar = document.querySelector<HTMLElement>("[data-ready-bar]");
    if (bar) bar.style.width = `${Math.round((done / checks.length) * 100)}%`;
    // What is left first, what is done after
    const sorted = [...checks].sort((a, b) => Number(a.done) - Number(b.done));
    list.replaceChildren(
      ...sorted.map((check) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = check.href;
        a.className = `admin-todo${check.done ? " is-done" : ""}`;
        const box = document.createElement("span");
        box.className = "admin-todo__box";
        box.setAttribute("aria-hidden", "true");
        box.innerHTML = check.done ? adminIconSvg("check") : "";
        const text = document.createElement("span");
        text.className = "admin-todo__text";
        const label = document.createElement("span");
        label.className = "admin-todo__label";
        label.textContent = check.label;
        const state = document.createElement("span");
        state.className = "sr-only";
        state.textContent = check.done ? " (fait)" : " (à faire)";
        text.append(label, state);
        if (check.detail && !check.done) {
          const detail = document.createElement("span");
          detail.className = "admin-todo__detail";
          detail.textContent = check.detail;
          text.append(detail);
        }
        a.append(box, text);
        if (!check.done) {
          const go = document.createElement("span");
          go.className = "admin-todo__go";
          go.textContent = "Compléter";
          a.append(go);
        }
        li.append(a);
        return li;
      }),
    );
  };

  const renderLast = (messages: Message[]) => {
    const list = document.querySelector<HTMLElement>("[data-last-list]");
    if (!list) return;
    if (messages.length === 0) {
      const li = document.createElement("li");
      li.className = "admin-checklist__loading";
      li.textContent = "Pas encore de message. Ils arriveront ici quand quelqu’un remplira le formulaire « Réserver ».";
      list.replaceChildren(li);
      return;
    }
    list.replaceChildren(
      ...messages.slice(0, 3).map((m) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = "/admin/messages";
        a.className = `admin-last__item${m.read ? "" : " is-new"}`;
        const initial = document.createElement("span");
        initial.className = "admin-last__avatar";
        initial.setAttribute("aria-hidden", "true");
        initial.textContent = m.name.trim().charAt(0).toUpperCase();
        const body = document.createElement("span");
        body.className = "admin-last__body";
        const top = document.createElement("span");
        top.className = "admin-last__top";
        const name = document.createElement("span");
        name.className = "admin-last__name";
        name.textContent = m.name;
        const date = document.createElement("span");
        date.className = "admin-last__date";
        date.textContent = new Date(m.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
        top.append(name);
        if (!m.read) {
          const chip = document.createElement("span");
          chip.className = "admin-chip admin-chip--new";
          chip.textContent = "Nouveau";
          top.append(chip);
        }
        top.append(date);
        const excerpt = document.createElement("span");
        excerpt.className = "admin-last__excerpt";
        excerpt.textContent = [m.goal, m.message].filter(Boolean).join(" · ");
        body.append(top, excerpt);
        li.append(a);
        a.append(initial, body);
        return li;
      }),
    );
  };

  const load = async () => {
    const [settings, messages, avis, services, videos] = await Promise.all([
      api<Settings>("/settings"),
      api<Message[]>("/messages"),
      api<Item[]>("/temoignages/admin"),
      api<Item[]>("/programmes/admin"),
      api<Item[]>("/videos/admin"),
    ]);

    const now = new Date();
    const thisMonth = messages.filter((m) => {
      const d = new Date(m.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const avisOnline = online(avis).filter((item) => item.consent);
    setText('[data-stat="messages"]', String(thisMonth.length));
    setText('[data-stat="temoignages"]', String(avisOnline.length));
    setText('[data-stat="programmes"]', String(online(services).length));
    setText('[data-stat="videos"]', String(online(videos).filter((v) => v.file?.url).length));

    const legal = settings.legal ?? {};
    const legalNeeded = { name: "nom", status: "statut", siret: "SIRET", address: "adresse", insurance: "assurance", host: "hébergeur" };
    const legalMissing = Object.entries(legalNeeded)
      .filter(([key]) => !legal[key]?.trim())
      .map(([, label]) => label);

    renderChecks([
      {
        label: "Votre photo d’accueil",
        detail: "La grande photo en haut du site.",
        done: Boolean(settings.photos?.hero?.url),
        href: "/admin/photos",
      },
      {
        label: "Votre photo « À propos »",
        detail: "Celle de la page qui vous présente.",
        done: Boolean(settings.photos?.about?.url),
        href: "/admin/photos",
      },
      {
        label: "Votre téléphone ou e-mail",
        detail: "Pour que vos clients puissent vous joindre.",
        done: Boolean(settings.phone?.trim() || settings.email?.trim()),
        href: "/admin/infos",
      },
      {
        label: "Vos réseaux sociaux",
        detail: "Instagram, TikTok… affichés en bas du site.",
        done: (settings.socials ?? []).some((s) => s.url?.trim()),
        href: "/admin/infos",
      },
      {
        label: "Les mentions légales",
        detail: legalMissing.length ? `Il manque\u202f: ${legalMissing.join(", ")}.` : undefined,
        done: legalMissing.length === 0,
        href: "/admin/mentions-legales",
      },
      {
        label: "Au moins un avis client",
        detail: "Avec l’accord écrit du client.",
        done: avisOnline.length > 0,
        href: "/admin/temoignages",
      },
      {
        label: "Un avis en haut de l’accueil",
        detail: "Cochez votre avis préféré dans « Avis clients ».",
        done: avisOnline.some((item) => item.hero),
        href: "/admin/temoignages",
      },
      {
        label: "Au moins une vidéo",
        detail: "Une courte vidéo d’entraînement.",
        done: online(videos).some((v) => v.file?.url),
        href: "/admin/videos",
      },
    ]);
    renderLast(messages);
  };

  load().catch((err) => {
    setText("[data-ready-count]", "");
    const list = document.querySelector<HTMLElement>("[data-ready-list]");
    if (list) list.innerHTML = "";
    const li = document.createElement("li");
    li.className = "admin-checklist__loading";
    li.textContent = errorText(err);
    list?.append(li);
  });

  // The layout counts the unread messages for the menu badge and shares it
  document.addEventListener("admin:unread-loaded", (event) => {
    const count = (event as CustomEvent<number>).detail;
    const title = document.querySelector<HTMLElement>("[data-welcome-unread]");
    const card = document.querySelector<HTMLElement>("[data-welcome-messages]");
    if (!title || !card) return;
    title.textContent =
      count === 0 ? "Aucun nouveau message" : `Vous avez ${count} nouveau${count > 1 ? "x" : ""} message${count > 1 ? "s" : ""} !`;
    card.classList.toggle("has-unread", count > 0);
  });
};
