// /admin/photos/galerie: copies the default photos into an empty gallery (D40).
import { api, errorText } from "./api";

export const startGalleryStarters = () => {
  type Starter = { src: string; alt: { fr: string; en: string; tr: string } };
  const card = document.querySelector<HTMLElement>("[data-starters]");
  const button = document.querySelector<HTMLButtonElement>("[data-starters-add]");
  const status = document.querySelector<HTMLElement>("[data-starters-status]");

  if (card && button && status) {
    const starters = JSON.parse(card.dataset.starters as string) as Starter[];
    // Only offered while the gallery is empty
    api<unknown[]>("/photos/admin")
      .then((items) => {
        card.hidden = items.length > 0;
      })
      .catch(() => {});

    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        for (const [i, photo] of starters.entries()) {
          status.textContent = `Envoi de la photo ${i + 1} sur ${starters.length}…`;
          const blob = await (await fetch(photo.src)).blob();
          const data = new FormData();
          data.append("file", new File([blob], `depart-${i + 1}.jpg`, { type: "image/jpeg" }));
          const { url } = await api<{ url: string }>("/uploads", { method: "POST", body: data });
          await api("/photos", {
            method: "POST",
            json: { image: { url, alt: photo.alt.fr }, i18n: { en: { alt: photo.alt.en }, tr: { alt: photo.alt.tr } }, visible: true },
          });
        }
        location.reload();
      } catch (err) {
        status.textContent = errorText(err);
        button.disabled = false;
      }
    });
  }
};
