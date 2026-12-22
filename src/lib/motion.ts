// Scroll reveals and pointer tilt (docs/03-design-system.md §8). The CSS in
// global.css does the animating; this only flags what entered the viewport
// and feeds the pointer position to [data-tilt] elements. Runs only when the
// inline script in BaseLayout armed the page (no reduced motion). The reveals
// hide nothing before this script: it first marks what is already on screen,
// then arms the hiding CSS (class "reveal"), so a slow script never leaves a
// blank page (audit A2).

declare global {
  interface Window {
    __motion?: boolean;
  }
}

/** Blocks revealed on scroll: must match the selectors in global.css */
const REVEAL = "main :is(section, header) > .container-site > *, main section.container-site > *, [data-stagger]";
/** Largest tilt, in degrees */
const TILT_MAX = 7;

const reveal = () => {
  const targets = document.querySelectorAll<HTMLElement>(REVEAL);
  if (!("IntersectionObserver" in window)) {
    for (const el of targets) el.classList.add("is-in");
    return;
  }
  // What is on screen (or above it) is shown at once, without animation
  for (const el of targets) {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in");
  }
  document.documentElement.classList.add("reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // Also reveal what is already above the screen (fast fling, anchor,
        // restored scroll): nothing may stay blank behind the reader
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) continue;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      }
    },
    // Starts a quarter of a screen before the block comes into view, so on a
    // phone it is already there (or nearly) when it scrolls in
    { rootMargin: "0px 0px 25% 0px" },
  );
  for (const el of targets) if (!el.classList.contains("is-in")) observer.observe(el);
};

const tilt = () => {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  for (const el of document.querySelectorAll<HTMLElement>("[data-tilt]")) {
    let frame = 0;
    el.addEventListener("pointermove", (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = el.getBoundingClientRect();
        // -0.5 … 0.5 from the element's centre
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        el.dataset.tilting = "";
        el.style.setProperty("--ry", `${(x * TILT_MAX * 2).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-y * TILT_MAX * 2).toFixed(2)}deg`);
      });
    });
    el.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      delete el.dataset.tilting;
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    });
  }
};

export const startMotion = () => {
  if (!document.documentElement.classList.contains("motion")) return;
  window.__motion = true;
  reveal();
  tilt();
};
