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

  const panel = document.querySelector<HTMLElement>(".profile-panel");
  if (!panel) return;
  panel.classList.add("hero-3d");
  let frame = 0;
  let clientX = 0;
  let clientY = 0;
  const reset = () => {
    panel.style.setProperty("--tilt-x", "0deg");
    panel.style.setProperty("--tilt-y", "0deg");
    panel.style.setProperty("--glow-x", "50%");
    panel.style.setProperty("--glow-y", "50%");
  };
  const update = () => {
    frame = 0;
    const rect = panel.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width - 0.5;
    const y = (clientY - rect.top) / rect.height - 0.5;
    panel.style.setProperty("--tilt-x", `${(x * 7).toFixed(2)}deg`);
    panel.style.setProperty("--tilt-y", `${(-y * 7).toFixed(2)}deg`);
    panel.style.setProperty("--glow-x", `${((x + 0.5) * 100).toFixed(1)}%`);
    panel.style.setProperty("--glow-y", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  panel.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      clientX = event.clientX;
      clientY = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    },
    { signal },
  );
  panel.addEventListener("pointerleave", reset, { signal });
  panel.addEventListener("pointercancel", reset, { signal });
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame);
      reset();
    },
    { once: true },
  );
}
