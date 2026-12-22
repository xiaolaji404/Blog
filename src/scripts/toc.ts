/** Keep navigation state correct between headings, including tall code blocks. */
export function setupToc(signal: AbortSignal) {
  const details = document.querySelector<HTMLDetailsElement>("#article-toc");
  const article = document.querySelector<HTMLElement>("#article-body");
  const nav = details?.querySelector<HTMLElement>(".toc-navigation");
  const track = nav?.querySelector<HTMLElement>(".toc-track");
  if (!details || !article || !nav || !track) return;

  const links = [...nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
  const entries = links.flatMap((link) => {
    const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    return heading ? [{ link, heading, top: 0 }] : [];
  });
  if (!entries.length) return;
  const percentage = details.querySelector("[data-toc-percentage]");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const compact = matchMedia("(max-width: 1100px)");
  if (compact.matches) details.open = false;

  let active = -1;
  let hovered: HTMLAnchorElement | null = null;
  let frame = 0;
  let needsMeasure = true;
  let articleTop = 0;
  let articleHeight = 0;
  const options = { signal };

  function moveIndicator(link: HTMLAnchorElement, kind: "active" | "hover") {
    const row = link.getBoundingClientRect();
    const container = track!.getBoundingClientRect();
    track!.style.setProperty(`--${kind}-y`, `${row.top - container.top}px`);
    track!.style.setProperty(`--${kind}-height`, `${row.height}px`);
  }
  function revealActive(link: HTMLAnchorElement) {
    // Do not move the menu under a pointer or while navigating it by keyboard.
    if (!details!.open || nav!.matches(":hover") || nav!.querySelector("a:focus-visible")) return;
    const row = link.getBoundingClientRect();
    const bounds = nav!.getBoundingClientRect();
    if (row.top < bounds.top + 12 || row.bottom > bounds.bottom - 12) {
      nav!.scrollTo({
        top: nav!.scrollTop + row.top - bounds.top - bounds.height / 2 + row.height / 2,
        behavior: reducedMotion.matches ? "instant" : "smooth",
      });
    }
  }
  function update() {
    frame = 0;
    const scroll = window.scrollY;
    if (needsMeasure) {
      const bounds = article!.getBoundingClientRect();
      articleTop = bounds.top + scroll;
      articleHeight = bounds.height;
      for (const entry of entries) entry.top = entry.heading.getBoundingClientRect().top + scroll;
    }
    const progress = Math.min(
      1,
      Math.max(0, (scroll - articleTop + 140) / Math.max(1, articleHeight - innerHeight + 140)),
    );
    details!.style.setProperty("--reading-progress", String(progress));
    if (percentage) percentage.textContent = Math.round(progress * 100) + "%";

    let next = 0;
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].top <= scroll + 144) next = i;
      else break;
    }
    if (progress >= 0.999) next = entries.length - 1;
    const changed = next !== active;
    if (changed) {
      active = next;
      for (let i = 0; i < entries.length; i++) {
        if (i === active) entries[i].link.setAttribute("aria-current", "location");
        else entries[i].link.removeAttribute("aria-current");
      }
    }
    if (details!.open && (changed || needsMeasure)) {
      moveIndicator(entries[active].link, "active");
      track!.dataset.active = "true";
      revealActive(entries[active].link);
    }
    if (hovered && needsMeasure && details!.open) moveIndicator(hovered, "hover");
    needsMeasure = false;
  }
  function schedule(measure = false) {
    if (signal.aborted) return;
    needsMeasure ||= measure;
    if (!frame) frame = requestAnimationFrame(update);
  }
  function showHover(link: HTMLAnchorElement) {
    hovered = link;
    moveIndicator(link, "hover");
    track!.dataset.hover = "true";
  }
  function clearHover() {
    const focused = links.find((link) => link.matches(":focus-visible"));
    if (focused) showHover(focused);
    else {
      hovered = null;
      track!.dataset.hover = "false";
    }
  }
  nav.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType === "touch") return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a");
      if (link && links.includes(link)) showHover(link);
    },
    options,
  );
  nav.addEventListener(
    "pointerleave",
    () => {
      clearHover();
      if (active >= 0) revealActive(entries[active].link);
    },
    options,
  );
  nav.addEventListener(
    "focusin",
    (event) => {
      const link = event.target as HTMLAnchorElement;
      if (links.includes(link) && link.matches(":focus-visible")) showHover(link);
    },
    options,
  );
  nav.addEventListener("focusout", () => queueMicrotask(clearHover), options);
  window.addEventListener("scroll", () => schedule(), { ...options, passive: true });
  window.addEventListener("resize", () => schedule(true), options);
  details.addEventListener("toggle", () => schedule(true), options);
  // On narrow screens the accordion moves the article without resizing it.
  details.addEventListener("transitionend", () => schedule(true), options);
  compact.addEventListener(
    "change",
    () => {
      details.open = !compact.matches;
      schedule(true);
    },
    options,
  );
  const resize = new ResizeObserver(() => schedule(true));
  resize.observe(article);
  resize.observe(nav);
  document.fonts.ready.then(() => {
    if (!signal.aborted) schedule(true);
  });
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    },
    { once: true },
  );
  schedule(true);
}
