// Language dropdown of the header (layout/LangSwitcher.astro).

export const startLangSwitcher = () => {
  // Close the header dropdown on outside click, on Escape, and when another opens
  for (const details of document.querySelectorAll<HTMLDetailsElement>("[data-lang-switcher]")) {
    document.addEventListener("click", (event) => {
      if (details.open && !details.contains(event.target as Node)) details.open = false;
    });
    details.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && details.open) {
        details.open = false;
        details.querySelector("summary")?.focus();
      }
    });
  }
};
