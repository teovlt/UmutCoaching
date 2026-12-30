// Behaviour of CollectionEditor.astro: loads every item (hidden ones too)
// from /api/<collection>/admin and handles add, edit, show / hide, reorder and
// delete. Text from the API is only ever set through textContent.
import { type AdminIconName, adminIconSvg } from "@/components/admin/icons";
import { type CollectionKey, collectionFields } from "@/lib/admin/schemas";
import { api, errorText, requireLogin } from "./api";
import { clearError, confirmAction, showError, toast } from "./feedback";
import { reviewPhotos } from "@/lib/reviews";
import { fillForm, readForm, setupConditions, setupImages, setupVideos } from "./form";

type Item = Record<string, unknown> & { id: string; visible?: boolean };

const formats: Record<string, string> = { salle: "en salle", "en-ligne": "en ligne", hybride: "salle + en ligne" };

const price = (item: Item) => {
  if (item.priceLabel) return String(item.priceLabel);
  if (item.priceFrom === undefined || item.priceFrom === null) return "sans prix affiché";
  const symbol = item.currency === "EUR" ? "€" : String(item.currency);
  return `dès ${item.priceFrom} ${symbol}${item.priceUnit ? ` ${item.priceUnit}` : ""}`;
};

// Title and small labels of each list row
const describe: Record<CollectionKey, (item: Item) => { title: string; meta: string[]; thumbs?: string[] }> = {
  photos: (item) => {
    const image = item.image as { url?: string; alt?: string } | undefined;
    return {
      title: image?.alt || "Photo sans description",
      meta: [image?.url ? "" : "pas encore de fichier", image?.alt ? "" : "ajoutez une description"],
      ...(image?.url ? { thumbs: [image.url] } : {}),
    };
  },
  programmes: (item) => ({
    title: String(item.title),
    meta: [formats[String(item.format)] ?? "", String(item.duration ?? ""), price(item), item.featured ? "recommandé" : ""],
  }),
  faqs: (item) => ({
    title: String(item.question),
    meta: [`pages\u202f: ${(item.pages as string[] | undefined)?.join(", ") || "aucune"}`],
  }),
  videos: (item) => ({
    title: String(item.title),
    meta: [
      (item.file as { url?: string } | undefined)?.url ? "vidéo prête" : "pas encore de fichier vidéo",
      item.link ? "lien Instagram / TikTok" : "",
    ],
  }),
  temoignages: (item) => {
    const photos = reviewPhotos(item as Parameters<typeof reviewPhotos>[0]);
    return {
      title: String(item.name),
      meta: [
        item.hero ? "en haut de l’accueil" : "",
        typeof item.rating === "number" ? `${"★".repeat(item.rating)} ${item.rating}/5` : "",
        String(item.context ?? ""),
        photos?.kind === "pair" ? "photos avant / après" : "",
        item.consentDate ? `accord du ${new Date(String(item.consentDate)).toLocaleDateString("fr-FR")}` : "",
      ],
      ...(photos ? { thumbs: photos.kind === "pair" ? [photos.before.url, photos.after.url] : [photos.photo.url] } : {}),
    };
  },
};

// Values of a new item before Umut fills the form
const defaults: Record<CollectionKey, Record<string, unknown>> = {
  programmes: { format: "salle", currency: "EUR", status: "", visible: true },
  faqs: { pages: ["accueil"], visible: true },
  temoignages: { consent: false, photoMode: "photo", visible: true },
  videos: { visible: true },
  photos: { visible: true },
};

const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const iconButton = (label: string, icon: AdminIconName) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "admin-icon-btn";
  button.setAttribute("aria-label", label);
  button.title = label;
  button.innerHTML = adminIconSvg(icon);
  return button;
};

const textButton = (label: string, accessibleName: string, icon: AdminIconName, variant = "secondary") => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `admin-btn admin-btn--${variant}`;
  button.innerHTML = adminIconSvg(icon);
  button.append(label);
  button.setAttribute("aria-label", accessibleName);
  return button;
};

const chip = (text: string, tone = "neutral") => {
  const span = document.createElement("span");
  span.className = `admin-chip admin-chip--${tone}`;
  span.textContent = text;
  return span;
};

export const mountCollection = (root: HTMLElement) => {
  requireLogin();

  const key = root.dataset.collection as CollectionKey;
  const itemName = root.dataset.itemName ?? "un élément";
  const emptyText = root.dataset.empty ?? `Rien pour l’instant. Cliquez sur «\u202fAjouter ${itemName}\u202f».`;
  const fields = collectionFields[key];
  const list = root.querySelector<HTMLOListElement>("[data-list]") as HTMLOListElement;
  const status = root.querySelector<HTMLElement>("[data-status]") as HTMLElement;
  const dialog = root.querySelector<HTMLDialogElement>("[data-editor]") as HTMLDialogElement;
  const form = root.querySelector<HTMLFormElement>("[data-form]") as HTMLFormElement;
  const formError = root.querySelector<HTMLElement>("[data-form-error]") as HTMLElement;
  const editorTitle = root.querySelector<HTMLElement>("[data-editor-title]") as HTMLElement;

  let items: Item[] = [];
  let editing: Item | null = null;
  // Where focus goes back when the dialog closes
  let opener: HTMLElement | null = null;

  const say = (text: string) => {
    status.textContent = text;
  };

  const count = () => {
    const shown = items.filter((item) => item.visible !== false).length;
    if (items.length === 0) say("Rien pour l’instant.");
    else say(`${items.length} au total, dont ${shown} affiché${shown > 1 ? "s" : ""} sur le site.`);
  };

  const render = () => {
    list.replaceChildren();
    if (items.length === 0) {
      const empty = document.createElement("li");
      empty.className = "admin-empty";
      empty.innerHTML = adminIconSvg("sparkles", "admin-icon admin-icon--lg");
      const text = document.createElement("p");
      text.textContent = emptyText;
      empty.append(text);
      list.append(empty);
    }

    items.forEach((item, index) => {
      const { title, meta, thumbs } = describe[key](item);
      const hidden = item.visible === false;
      const li = document.createElement("li");
      li.dataset.id = item.id;
      li.className = `admin-row${hidden ? " admin-row--hidden" : ""}`;

      const position = document.createElement("span");
      position.className = "admin-row__position";
      position.textContent = String(index + 1);
      position.setAttribute("aria-hidden", "true");

      const text = document.createElement("div");
      text.className = "admin-row__text";
      const heading = document.createElement("p");
      heading.className = "admin-row__title";
      heading.textContent = title;
      const metaLine = document.createElement("p");
      metaLine.className = "admin-row__meta";
      metaLine.append(hidden ? chip("Masqué du site", "hidden") : chip("En ligne", "online"));
      for (const part of meta.filter(Boolean)) metaLine.append(chip(part));
      text.append(heading, metaLine);

      const actions = document.createElement("div");
      actions.className = "admin-row__actions";
      const up = iconButton(`Monter «\u202f${title}\u202f» d’une place`, "up");
      const down = iconButton(`Descendre «\u202f${title}\u202f» d’une place`, "down");
      up.disabled = index === 0;
      down.disabled = index === items.length - 1;
      up.addEventListener("click", () => move(index, -1));
      down.addEventListener("click", () => move(index, 1));

      const toggle = textButton(
        hidden ? "Afficher" : "Masquer",
        `${hidden ? "Afficher" : "Masquer"} «\u202f${title}\u202f» sur le site`,
        hidden ? "eye" : "eyeOff",
      );
      toggle.addEventListener("click", () => toggleVisible(item));
      // Secondary: a column of blue buttons drowned the real primary action, « Ajouter » (audit E3)
      const edit = textButton("Modifier", `Modifier «\u202f${title}\u202f»`, "pencil");
      edit.addEventListener("click", () => openEditor(item, edit));
      const remove = textButton("Supprimer", `Supprimer «\u202f${title}\u202f»`, "trash", "danger-soft");
      remove.addEventListener("click", () => removeItem(item, title));

      up.dataset.action = "up";
      down.dataset.action = "down";
      toggle.dataset.action = "toggle";
      edit.dataset.action = "edit";
      remove.dataset.action = "remove";
      const arrows = document.createElement("div");
      arrows.className = "admin-row__arrows";
      arrows.append(up, down);
      actions.append(arrows, edit, toggle, remove);
      if (thumbs?.length) {
        // One photo, or before / after side by side in the same square
        const box = document.createElement("span");
        box.className = "admin-row__thumb";
        for (const src of thumbs) {
          const img = document.createElement("img");
          img.src = src;
          img.alt = "";
          img.loading = "lazy";
          box.append(img);
        }
        li.append(position, box, text, actions);
      } else li.append(position, text, actions);
      list.append(li);
    });
    count();
  };

  // Every change redraws the list: put the keyboard back on the same button
  // of the same row (or its "Modifier" if that one is now disabled)
  const focusRow = (id: string, action: string) => {
    const row = list.querySelector<HTMLElement>(`li[data-id="${CSS.escape(id)}"]`);
    const target =
      row?.querySelector<HTMLButtonElement>(`[data-action="${action}"]:not(:disabled)`) ??
      row?.querySelector<HTMLButtonElement>('[data-action="edit"]');
    target?.focus();
  };

  const load = async () => {
    try {
      items = await api<Item[]>(`/${key}/admin`);
      render();
    } catch (err) {
      say("");
      toast("error", `Oups, la liste n’a pas pu être chargée\u202f: ${errorText(err)}`);
    }
  };

  const move = async (index: number, delta: number) => {
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(index + delta, 0, moved as Item);
    try {
      items = await api<Item[]>(`/${key}/reorder`, { method: "PUT", json: { ids: next.map((item) => item.id) } });
      render();
      focusRow((moved as Item).id, delta < 0 ? "up" : "down");
      toast("success", "Nouvel ordre enregistré ✓");
    } catch (err) {
      toast("error", `Oups, ça n’a pas marché\u202f: ${errorText(err)}`);
    }
  };

  const toggleVisible = async (item: Item) => {
    try {
      const updated = await api<Item>(`/${key}/${item.id}`, { method: "PUT", json: { visible: item.visible === false } });
      items = items.map((i) => (i.id === item.id ? updated : i));
      render();
      focusRow(item.id, "toggle");
      toast("success", updated.visible === false ? "C’est masqué\u202f: on ne le voit plus sur le site ✓" : "C’est affiché sur le site ✓");
    } catch (err) {
      toast("error", `Oups, ça n’a pas marché\u202f: ${errorText(err)}`);
    }
  };

  const removeItem = async (item: Item, title: string) => {
    const sure = await confirmAction({
      title: `Supprimer «\u202f${title}\u202f»\u202f?`,
      text: "Il sera effacé pour de bon, impossible de le récupérer. Pour seulement le retirer du site sans le perdre, choisissez plutôt «\u202fMasquer\u202f».",
      confirm: "Oui, supprimer",
    });
    if (!sure) return;
    try {
      await api(`/${key}/${item.id}`, { method: "DELETE" });
      const index = items.findIndex((i) => i.id === item.id);
      items = items.filter((i) => i.id !== item.id);
      render();
      // Next row (or the previous one if it was the last), else "Ajouter"
      const neighbour = items[Math.min(index, items.length - 1)];
      if (neighbour) focusRow(neighbour.id, "edit");
      else root.querySelector<HTMLElement>("[data-add]")?.focus();
      toast("success", "C’est supprimé ✓");
    } catch (err) {
      toast("error", `Oups, ça n’a pas marché\u202f: ${errorText(err)}`);
    }
  };

  const openEditor = (item: Item | null, from: HTMLElement) => {
    editing = item;
    opener = from;
    form.reset();
    clearError(formError);
    fillForm(form, fields, item ?? defaults[key]);
    editorTitle.textContent = item ? `Modifier ${describe[key](item).title}` : `Ajouter ${itemName}`;
    dialog.showModal();
  };

  const closeEditor = () => dialog.close();

  // After a save the list is redrawn and the opener is gone: focusRow takes over
  dialog.addEventListener("close", () => {
    if (opener?.isConnected) opener.focus();
  });
  for (const button of root.querySelectorAll("[data-close]")) button.addEventListener("click", closeEditor);
  root.querySelector<HTMLElement>("[data-add]")?.addEventListener("click", (event) => openEditor(null, event.currentTarget as HTMLElement));
  setupImages(form);
  setupVideos(form);
  setupConditions(form);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError(formError);
    // Native checks (required fields, e-mail…), shown by the browser
    if (!form.reportValidity()) return;
    const data = readForm(form, fields);
    // Umut doesn't have to know URL rules: "Coaching Pré-natal" → coaching-pre-natal
    if (key === "programmes") data.slug = slugify(String(data.slug || data.title || ""));
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      let saved: Item;
      if (editing) {
        saved = await api<Item>(`/${key}/${editing.id}`, { method: "PUT", json: data });
        items = items.map((i) => (i.id === saved.id ? saved : i));
      } else {
        saved = await api<Item>(`/${key}`, { method: "POST", json: data });
        items = [...items, saved];
      }
      // The dialog's close event fires later: don't let it send focus back to the opener
      opener = null;
      closeEditor();
      render();
      focusRow(saved.id, "edit");
      toast("success", "C’est enregistré, c’est en ligne ✓");
    } catch (err) {
      showError(formError, errorText(err));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  load();

  // Shortcut of the documentation (/admin/faq#ajouter): open the empty form
  // right away, once (a reload must not open it again)
  const add = root.querySelector<HTMLElement>("[data-add]");
  if (location.hash === "#ajouter" && add) {
    history.replaceState(history.state, "", location.pathname + location.search);
    openEditor(null, add);
  }
};

export const startCollections = () => {
  for (const root of document.querySelectorAll<HTMLElement>("[data-collection]")) mountCollection(root);
};
