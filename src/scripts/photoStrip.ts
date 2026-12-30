// Pause button of the scrolling photo band (sections/PhotoStrip.astro).

export const startPhotoStrip = () => {
  // The button only exists with JavaScript and without reduced motion: the
  // band scrolls only then (.motion, see BaseLayout).
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll<HTMLElement>("[data-strip]").forEach((strip) => {
      const toggle = strip.querySelector<HTMLButtonElement>("[data-strip-toggle]");
      if (!toggle) return;
      toggle.classList.remove("hidden");
      toggle.addEventListener("click", () => {
        const paused = strip.toggleAttribute("data-paused");
        toggle.setAttribute("aria-label", (paused ? toggle.dataset.labelPlay : toggle.dataset.labelPause) ?? "");
      });
    });
  }
};
