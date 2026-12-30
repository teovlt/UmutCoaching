// /admin/documentation: the search of the manual (D50).
import { requireLogin } from "./api";

export const startDocumentation = () => {
  requireLogin();

  // Search: keeps the items that contain every word (accents ignored), hides
  // the groups left empty. `data-nomatch` and not `hidden`, which already
  // hides the developer's parts.
  const root = document.querySelector<HTMLElement>("[data-doc]") as HTMLElement;
  const input = root.querySelector<HTMLInputElement>("#doc-search") as HTMLInputElement;
  const status = root.querySelector<HTMLElement>("[data-doc-status]") as HTMLElement;
  const toc = root.querySelector<HTMLElement>("[data-doc-toc]") as HTMLElement;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[’']/g, " ").replace(/\s+/g, " ").toLowerCase();

  const items = all("[data-doc-item]").map((el) => ({ el, text: plain(el.textContent) }));
  const containers = all("[data-doc-group], [data-doc-fields]");
  let searching = false;

  const search = () => {
    const words = plain(input.value).trim().split(" ").filter(Boolean);
    const active = words.length > 0;
    if (!active && !searching) return;
    searching = active;

    let found = 0;
    for (const { el, text } of items) {
      const match = words.every((word) => text.includes(word));
      el.toggleAttribute("data-nomatch", !match);
      if (match && !el.closest("[hidden]")) found += 1;
    }
    for (const box of containers) box.toggleAttribute("data-nomatch", !box.querySelector("[data-doc-item]:not([data-nomatch])"));
    toc.toggleAttribute("data-nomatch", active);
    // The matching fields must be visible; the how-tos show their title, and
    // open by themselves only when there are few
    for (const box of all("details[data-doc-fields]")) (box as HTMLDetailsElement).open = active;
    for (const box of all("details[data-doc-item]"))
      (box as HTMLDetailsElement).open = active && found <= 4 && !box.hasAttribute("data-nomatch");

    if (!active) status.textContent = "";
    else if (found === 0) status.textContent = "Aucun résultat. Essayez un autre mot, plus court.";
    else status.textContent = `${found} résultat${found > 1 ? "s" : ""}.`;
  };
  input.addEventListener("input", search);
  // The browser can restore the field when coming back to the page
  search();
};
