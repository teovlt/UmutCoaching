// Draws each progress curve (ui/ProgressChart.astro) once it is on screen.

export const startProgressCharts = () => {
  const charts = document.querySelectorAll<HTMLElement>("[data-progress-chart]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.drawn = "";
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.4 },
    );
    for (const chart of charts) {
      chart.dataset.armed = "";
      observer.observe(chart);
    }
  }
};
