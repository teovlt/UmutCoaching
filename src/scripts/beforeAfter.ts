// Before / after slider of a review (ui/BeforeAfter.astro, D59).

export const startBeforeAfter = () => {
  for (const root of document.querySelectorAll<HTMLElement>("[data-compare]")) {
    const range = root.querySelector<HTMLInputElement>("input");
    if (!range) continue;
    const update = () => root.style.setProperty("--pos", `${range.value}%`);
    range.addEventListener("input", update);
    // A click (or tap) anywhere on the photo brings the handle there
    root.addEventListener("click", (event) => {
      if (event.target === range) return;
      const box = root.getBoundingClientRect();
      range.value = String(((event.clientX - box.left) / box.width) * 100);
      update();
      // The arrow keys then move the handle, not the carousel
      range.focus({ preventScroll: true });
    });
    update();
  }
};
