// « ? » bubbles of /admin (components/admin/Tip.astro). CSS shows a bubble on
// hover and on keyboard focus; this adds tap / click to pin it open (touch
// screens have no hover), Escape to hide it (WCAG 1.4.13) and a click
// elsewhere to close it. Event delegation: bubbles added later work too.

const tips = () => document.querySelectorAll<HTMLElement>("[data-tip]");

const close = (tip: HTMLElement) => {
  tip.removeAttribute("data-open");
};

export const setupTips = () => {
  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    const button = target?.closest<HTMLButtonElement>(".admin-tip__btn");
    const current = button?.closest<HTMLElement>("[data-tip]") ?? null;
    for (const tip of tips()) if (tip !== current && !tip.contains(target)) close(tip);
    if (!current) return;
    // A tip inside a <label> must not tick the checkbox
    event.preventDefault();
    if (current.hasAttribute("data-open")) {
      // Second click: hide it, even though the pointer and the focus are still on it
      close(current);
      current.setAttribute("data-dismissed", "");
    } else {
      current.removeAttribute("data-dismissed");
      current.setAttribute("data-open", "");
    }
  });

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      let handled = false;
      for (const tip of tips()) {
        const shown = tip.hasAttribute("data-open") || tip.matches(":hover") || tip.matches(":focus-within");
        if (shown && !tip.hasAttribute("data-dismissed")) {
          close(tip);
          tip.setAttribute("data-dismissed", "");
          handled = true;
        }
      }
      // Escape hides the bubble without also closing the editing window
      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );

  // Once the pointer or the focus leaves, the bubble may show again next time
  const reset = (event: Event) => {
    const tip = (event.target as Element | null)?.closest<HTMLElement>("[data-tip]");
    if (tip && !tip.matches(":hover") && !tip.contains(document.activeElement)) tip.removeAttribute("data-dismissed");
  };
  document.addEventListener("mouseout", reset);
  document.addEventListener("focusout", (event) => {
    const tip = (event.target as Element | null)?.closest<HTMLElement>("[data-tip]");
    if (!tip) return;
    // focusout fires before the focus moves: check once it has moved
    requestAnimationFrame(() => {
      if (!tip.contains(document.activeElement)) close(tip);
      reset(event);
    });
  });
};
