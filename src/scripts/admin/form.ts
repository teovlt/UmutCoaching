// Fills an /admin form from an API document and reads it back as JSON,
// following the field list of src/lib/admin/schemas.ts.
import type { FieldDef } from "@/lib/admin/schemas";
import { errorText, upload } from "./api";

type Doc = Record<string, unknown>;

const getPath = (doc: Doc, path: string): unknown =>
  path.split(".").reduce<unknown>((value, key) => (value && typeof value === "object" ? (value as Doc)[key] : undefined), doc);

const setPath = (doc: Doc, path: string, value: unknown) => {
  const keys = path.split(".");
  const last = keys.pop() as string;
  let target = doc;
  for (const key of keys) {
    if (!target[key] || typeof target[key] !== "object") target[key] = {};
    target = target[key] as Doc;
  }
  target[last] = value;
};

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const control = (form: HTMLFormElement, name: string) => form.elements.namedItem(name) as Control | null;

const SEPARATOR = " | ";

/** The checkboxes of a `checks` field (they share its name) */
const checkboxes = (form: HTMLFormElement, name: string) =>
  [...form.querySelectorAll<HTMLInputElement>(`input[type="checkbox"][name="${name}"]`)];

/**
 * The progress bar of a photo / video field: `show(0…1)` while the file is
 * sent, `show(null)` while the API prepares it (moving bar, no percentage),
 * `hide()` at the end.
 */
const progressBar = (box: HTMLElement) => {
  const wrap = box.querySelector<HTMLElement>("[data-upload-progress]");
  const bar = wrap?.querySelector("progress");
  const percent = wrap?.querySelector<HTMLElement>("[data-upload-percent]");
  return {
    show(sent: number | null) {
      if (!wrap || !bar) return;
      wrap.classList.remove("hidden");
      if (sent === null) {
        bar.removeAttribute("value");
        if (percent) percent.textContent = "";
      } else {
        const value = Math.round(sent * 100);
        bar.value = value;
        if (percent) percent.textContent = `${value} %`;
      }
    },
    hide() {
      wrap?.classList.add("hidden");
    },
  };
};

type VideoFile = { url?: string; poster?: string; width?: number; height?: number; audio?: boolean };
const videoKeys = ["url", "poster", "width", "height", "audio"] as const;

export const fillForm = (form: HTMLFormElement, fields: FieldDef[], doc: Doc) => {
  for (const field of fields) {
    const value = getPath(doc, field.name);
    if (field.kind === "video") {
      const video = (value ?? {}) as VideoFile;
      for (const key of videoKeys) {
        const input = control(form, `${field.name}.${key}`);
        if (input) input.value = video[key] ? String(video[key]) : "";
      }
      showVideo(form, field.name, video.url ?? "", video.poster ?? "");
      continue;
    }
    if (field.kind === "checks") {
      const ticked = Array.isArray(value) ? value.map(String) : [];
      for (const box of checkboxes(form, field.name)) box.checked = ticked.includes(box.value);
      continue;
    }
    if (field.kind === "image") {
      const image = (value ?? {}) as { url?: string; alt?: string };
      const url = control(form, `${field.name}.url`);
      const alt = control(form, `${field.name}.alt`);
      if (url) url.value = image.url ?? "";
      if (alt) alt.value = image.alt ?? "";
      showImage(form, field.name, image.url ?? "");
      continue;
    }
    const el = control(form, field.name);
    if (!el) continue;
    if (field.kind === "checkbox") (el as HTMLInputElement).checked = Boolean(value);
    else if (field.kind === "date") el.value = typeof value === "string" ? value.slice(0, 10) : "";
    else if (field.kind === "lines") el.value = Array.isArray(value) ? value.join("\n") : "";
    else if (field.kind === "rows")
      el.value = Array.isArray(value)
        ? value.map((row: Doc) => field.keys.map((key) => String(row?.[key] ?? "")).join(SEPARATOR)).join("\n")
        : "";
    else el.value = value === undefined || value === null ? "" : String(value);
    // A value missing from an older document: keep the first option selected
    if (el instanceof HTMLSelectElement && el.selectedIndex < 0) el.selectedIndex = 0;
  }
  updateConditions(form);
};

/** Shows the `showIf` fields that match their select. The others are disabled
 *  too, so a hidden required field never blocks the form */
const updateConditions = (form: HTMLFormElement) => {
  for (const box of form.querySelectorAll<HTMLElement>("[data-show-if]")) {
    const shown = control(form, box.dataset.showIf as string)?.value === box.dataset.showValue;
    box.hidden = !shown;
    for (const el of box.querySelectorAll<HTMLInputElement | HTMLButtonElement>("input, textarea, select, button")) el.disabled = !shown;
  }
};

/** Follows the selects that `showIf` fields depend on */
export const setupConditions = (form: HTMLFormElement) => {
  form.addEventListener("change", (event) => {
    if (event.target instanceof HTMLSelectElement) updateConditions(form);
  });
};

export const readForm = (form: HTMLFormElement, fields: FieldDef[]): Doc => {
  const doc: Doc = {};
  for (const field of fields) {
    // Choice not selected: its photos and consent are cleared, not kept
    // unseen in the public API
    if (field.showIf && control(form, field.showIf.name)?.value !== field.showIf.value) {
      setPath(doc, field.name, field.kind === "image" ? { url: "", alt: "" } : field.kind === "checkbox" ? false : null);
      continue;
    }
    if (field.kind === "video") {
      const read = (key: string) => control(form, `${field.name}.${key}`)?.value ?? "";
      setPath(doc, field.name, {
        url: read("url"),
        poster: read("poster"),
        width: Number(read("width")) || 0,
        height: Number(read("height")) || 0,
        audio: read("audio") === "true",
      });
      continue;
    }
    if (field.kind === "checks") {
      setPath(
        doc,
        field.name,
        checkboxes(form, field.name)
          .filter((box) => box.checked)
          .map((box) => box.value),
      );
      continue;
    }
    if (field.kind === "image") {
      setPath(doc, field.name, {
        url: control(form, `${field.name}.url`)?.value ?? "",
        alt: control(form, `${field.name}.alt`)?.value.trim() ?? "",
      });
      continue;
    }
    const el = control(form, field.name);
    if (!el) continue;
    const raw = el.value;
    let value: unknown;
    switch (field.kind) {
      case "checkbox":
        value = (el as HTMLInputElement).checked;
        break;
      case "number":
        // null clears the price in MongoDB: the site shows [À CONFIRMER]
        value = raw.trim() === "" ? null : Number(raw.replace(",", "."));
        break;
      case "date":
        value = raw || null;
        break;
      case "lines":
        value = raw
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        break;
      case "rows":
        value = raw
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const parts = line.split("|").map((part) => part.trim());
            return Object.fromEntries(field.keys.map((key, i) => [key, parts[i] ?? ""]));
          });
        break;
      default:
        value = raw.trim();
    }
    setPath(doc, field.name, value);
  }
  return doc;
};

const showImage = (form: HTMLFormElement, name: string, url: string) => {
  const box = form.querySelector<HTMLElement>(`[data-image="${CSS.escape(name)}"]`);
  if (!box) return;
  const preview = box.querySelector<HTMLImageElement>("[data-image-preview]");
  const empty = box.querySelector<HTMLElement>("[data-image-empty]");
  if (preview) {
    preview.classList.toggle("hidden", !url);
    if (url) preview.src = url;
    else preview.removeAttribute("src");
  }
  empty?.classList.toggle("hidden", Boolean(url));
};

/** Wires the upload and remove buttons of every image field of the form */
export const setupImages = (form: HTMLFormElement) => {
  for (const box of form.querySelectorAll<HTMLElement>("[data-image]")) {
    const name = box.dataset.image as string;
    const urlInput = control(form, `${name}.url`) as HTMLInputElement;
    const file = box.querySelector<HTMLInputElement>("[data-image-file]");
    const status = box.querySelector<HTMLElement>("[data-image-status]");
    const say = (text: string) => {
      if (status) status.textContent = text;
    };

    file?.addEventListener("change", async () => {
      const chosen = file.files?.[0];
      if (!chosen) return;
      say("Envoi de la photo en cours…");
      const data = new FormData();
      data.append("file", chosen);
      const progress = progressBar(box);
      progress.show(0);
      try {
        const { url } = await upload<{ url: string }>("/uploads", data, (sent) => {
          progress.show(sent);
          if (sent === null) say("Photo reçue, préparation en cours…");
        });
        urlInput.value = url;
        showImage(form, name, url);
        say("Photo prête ✓ N’oubliez pas de cliquer sur «\u202fEnregistrer\u202f» en bas.");
      } catch (err) {
        say(`Oups, ça n’a pas marché\u202f: ${errorText(err)}`);
      } finally {
        progress.hide();
        file.value = "";
      }
    });

    box.querySelector("[data-image-remove]")?.addEventListener("click", () => {
      urlInput.value = "";
      showImage(form, name, "");
      say("Photo retirée. N’oubliez pas de cliquer sur «\u202fEnregistrer\u202f» en bas.");
    });
  }
};

const showVideo = (form: HTMLFormElement, name: string, url: string, poster: string) => {
  const box = form.querySelector<HTMLElement>(`[data-video="${CSS.escape(name)}"]`);
  if (!box) return;
  const preview = box.querySelector<HTMLVideoElement>("[data-video-preview]");
  const empty = box.querySelector<HTMLElement>("[data-video-empty]");
  if (preview) {
    preview.classList.toggle("hidden", !url);
    if (url) {
      preview.poster = poster;
      preview.src = url;
    } else {
      preview.removeAttribute("src");
      preview.removeAttribute("poster");
      preview.load();
    }
  }
  empty?.classList.toggle("hidden", Boolean(url));
};

/** Wires the upload and remove buttons of every video field of the form */
export const setupVideos = (form: HTMLFormElement) => {
  for (const box of form.querySelectorAll<HTMLElement>("[data-video]")) {
    const name = box.dataset.video as string;
    const file = box.querySelector<HTMLInputElement>("[data-video-file]");
    const status = box.querySelector<HTMLElement>("[data-video-status]");
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    const say = (text: string) => {
      if (status) status.textContent = text;
    };
    const set = (video: VideoFile) => {
      for (const key of videoKeys) {
        const input = control(form, `${name}.${key}`);
        if (input) input.value = video[key] ? String(video[key]) : "";
      }
      showVideo(form, name, video.url ?? "", video.poster ?? "");
    };

    file?.addEventListener("change", async () => {
      const chosen = file.files?.[0];
      if (!chosen) return;
      if (chosen.size > 300 * 1024 * 1024) {
        say("Oups, cette vidéo est trop lourde (300 Mo maximum). Essayez une vidéo plus courte.");
        file.value = "";
        return;
      }
      say(`Envoi de la vidéo en cours (${Math.ceil(chosen.size / (1024 * 1024))} Mo)… Gardez la page ouverte.`);
      // No save while the file is still being prepared
      if (submit) submit.disabled = true;
      const data = new FormData();
      data.append("file", chosen);
      const progress = progressBar(box);
      progress.show(0);
      try {
        set(
          await upload<VideoFile>("/uploads/video", data, (sent) => {
            progress.show(sent);
            if (sent === null) say("Vidéo reçue, compression en cours… Cela peut prendre une minute, gardez la page ouverte.");
          }),
        );
        say("Vidéo prête ✓ N’oubliez pas de cliquer sur «\u202fEnregistrer\u202f» en bas.");
      } catch (err) {
        say(`Oups, ça n’a pas marché\u202f: ${errorText(err)}`);
      } finally {
        progress.hide();
        file.value = "";
        if (submit) submit.disabled = false;
      }
    });

    box.querySelector("[data-video-remove]")?.addEventListener("click", () => {
      set({});
      say("Vidéo retirée. N’oubliez pas de cliquer sur «\u202fEnregistrer\u202f» en bas.");
    });
  }
};
