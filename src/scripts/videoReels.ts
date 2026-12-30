// Videos of the home page (sections/VideoReels.astro).

export const startVideoReels = () => {
  // Plays each video while it is on screen, pauses it when it leaves.
  // The visitor's pause wins until they press play again.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const videos = [...document.querySelectorAll<HTMLVideoElement>("[data-reel] video")];

  /** Mutes or unmutes one video and updates its sound button */
  const setSound = (video: HTMLVideoElement, on: boolean) => {
    video.muted = !on;
    const reel = video.closest<HTMLElement>("[data-reel]");
    const sound = reel?.querySelector<HTMLButtonElement>("[data-reel-sound]");
    reel?.toggleAttribute("data-sound", on);
    if (!sound) return;
    sound.setAttribute("aria-pressed", String(on));
    sound.setAttribute("aria-label", (on ? sound.dataset.labelMute : sound.dataset.labelUnmute) ?? "");
  };

  document.querySelectorAll<HTMLElement>("[data-reel]").forEach((reel) => {
    const video = reel.querySelector("video");
    const toggle = reel.querySelector<HTMLButtonElement>("[data-reel-toggle]");
    if (!video || !toggle) return;
    // Our own button replaces the native controls (kept without JavaScript)
    video.controls = false;
    toggle.classList.remove("hidden");
    let stoppedByVisitor = reduced;

    const sync = () => {
      const paused = video.paused;
      reel.toggleAttribute("data-paused", paused);
      toggle.setAttribute("aria-label", (paused ? toggle.dataset.labelPlay : toggle.dataset.labelPause) ?? "");
    };
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);

    const play = () => video.play().catch(() => sync());

    // Sound on: this video speaks (and plays), every other one goes quiet
    const sound = reel.querySelector<HTMLButtonElement>("[data-reel-sound]");
    if (sound) {
      sound.classList.remove("hidden");
      sound.addEventListener("click", () => {
        const on = video.muted;
        if (on) for (const other of videos) if (other !== video) setSound(other, false);
        setSound(video, on);
        if (on && video.paused) {
          stoppedByVisitor = false;
          play();
        }
      });
    }

    toggle.addEventListener("click", () => {
      if (video.paused) {
        stoppedByVisitor = false;
        play();
      } else {
        stoppedByVisitor = true;
        video.pause();
      }
    });

    new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        if (visible && !stoppedByVisitor) play();
        else if (!visible && !video.paused) {
          video.pause();
          // Out of sight, out of hearing: it comes back muted
          setSound(video, false);
        }
      },
      { threshold: 0.4 },
    ).observe(reel);
  });
};
