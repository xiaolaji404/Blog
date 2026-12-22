/** A small, local spotlight follows the pointer on feature cards. */
export function setupHover(signal: AbortSignal) {
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!finePointer.matches || reducedMotion.matches) return;
  document
    .querySelectorAll<HTMLElement>(".topic-card, .book-card, .post-card.featured")
    .forEach((card) => {
      card.classList.add("motion-surface");
      let frame = 0;
      let x = 0;
      let y = 0;
      card.addEventListener(
        "pointermove",
        (event) => {
          if (reducedMotion.matches || event.pointerType === "touch") return;
          x = event.clientX;
          y = event.clientY;
          if (!frame)
            frame = requestAnimationFrame(() => {
              frame = 0;
              const rect = card.getBoundingClientRect();
              card.style.setProperty("--pointer-x", `${x - rect.left}px`);
              card.style.setProperty("--pointer-y", `${y - rect.top}px`);
            });
        },
        { signal },
      );
      signal.addEventListener("abort", () => cancelAnimationFrame(frame), { once: true });
    });
}
