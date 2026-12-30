// Reviews carousel of the home page (sections/Results.astro).

export const startReviewsCarousel = () => {
  // Arrows and counter of the reviews carousel; scrolling itself stays native
  // (swipe, trackpad, keyboard), so the list works without this script
  for (const root of document.querySelectorAll<HTMLElement>("[data-carousel]")) {
    const track = root.querySelector<HTMLElement>("[data-carousel-track]");
    const navBox = root.querySelector<HTMLElement>("[data-carousel-nav]");
    const prev = root.querySelector<HTMLButtonElement>("[data-carousel-prev]");
    const next = root.querySelector<HTMLButtonElement>("[data-carousel-next]");
    const count = root.querySelector<HTMLElement>("[data-carousel-count]");
    if (!track || !navBox || !prev || !next || !count) continue;
    const items = [...track.children] as HTMLElement[];
    const pad = (n: number) => String(n).padStart(2, "0");
    const step = () => (items[1] ? items[1].offsetLeft - items[0]!.offsetLeft : track.clientWidth);
    const update = () => {
      const overflow = track.scrollWidth > track.clientWidth + 1;
      navBox.hidden = !overflow;
      const first = Math.round(track.scrollLeft / step());
      const visible = Math.max(1, Math.round(track.clientWidth / step()));
      count.textContent = `${pad(Math.min(first + visible, items.length))} / ${pad(items.length)}`;
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    };
    prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
    next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
    track.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    new ResizeObserver(update).observe(track);
    update();
  }
};
