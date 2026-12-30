// Full-screen menu of the public site on phones (layout/MobileMenu.astro).

export const startMobileMenu = () => {
  const root = document.querySelector<HTMLElement>("[data-mobile-menu]");
  const dialog = root?.querySelector("dialog");
  const openButton = root?.querySelector<HTMLButtonElement>("[data-menu-open]");
  const closeButton = root?.querySelector<HTMLButtonElement>("[data-menu-close]");

  if (dialog && openButton && closeButton) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let closing = false;

    const setOpen = (open: boolean) => {
      openButton.setAttribute("aria-expanded", String(open));
      document.documentElement.style.overflow = open ? "hidden" : "";
    };

    // Plays the closing animation (CSS, [data-closing]) then closes for real
    const close = () => {
      if (!dialog.open || closing) return;
      if (reduce.matches) return dialog.close();
      closing = true;
      dialog.dataset.closing = "";
      const panel = dialog;
      const done = () => {
        panel.removeEventListener("animationend", onEnd);
        delete dialog.dataset.closing;
        closing = false;
        dialog.close();
      };
      const onEnd = (event: AnimationEvent) => {
        if (event.target === panel) done();
      };
      panel.addEventListener("animationend", onEnd);
      // In case the animation never runs (hidden tab…)
      window.setTimeout(() => closing && done(), 600);
    };

    openButton.addEventListener("click", () => {
      dialog.showModal();
      setOpen(true);
    });
    closeButton.addEventListener("click", close);
    // Link to a section of this page (« Avis »): nothing reloads, so close the
    // menu first, then scroll (the page is locked while it is open)
    dialog.addEventListener("click", (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href*='#']");
      if (!link || link.pathname !== location.pathname) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      dialog.addEventListener(
        "close",
        () => {
          history.pushState(null, "", link.hash);
          target.scrollIntoView();
        },
        { once: true },
      );
      close();
    });
    // Escape: animate instead of closing at once
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });
    // Link clicks end here too; focus returns to the open button
    dialog.addEventListener("close", () => {
      setOpen(false);
      openButton.focus();
    });
    // Going back to desktop width with the menu open
    window.matchMedia("(min-width: 64rem)").addEventListener("change", (event) => {
      if (event.matches && dialog.open) dialog.close();
    });
  }
};
