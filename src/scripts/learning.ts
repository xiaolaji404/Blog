import { navigate } from "astro:transitions/client";
import { setupLiveLearningMap } from "./learning-map";

let controller: AbortController | undefined;

function setupLearning() {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  const root = document.querySelector<HTMLElement>("[data-learning]");
  if (!root) return;
  const revealNote = (hash: string, focus = false) => {
    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    const note = document.getElementById(id);
    if (!(note instanceof HTMLDetailsElement) || !root.contains(note)) return;
    let ancestor = note.parentElement?.closest("details");
    while (ancestor && root.contains(ancestor)) {
      ancestor.open = true;
      ancestor = ancestor.parentElement?.closest("details");
    }
    note.open = true;
    if (focus) note.querySelector("summary")?.focus({ preventScroll: true });
    return note;
  };
  root.addEventListener(
    "click",
    async (event) => {
      const link = (event.target as Element).closest("[data-note-link]");
      if (
        link &&
        !event.defaultPrevented &&
        !(event as MouseEvent).metaKey &&
        !(event as MouseEvent).ctrlKey &&
        !(event as MouseEvent).shiftKey &&
        !(event as MouseEvent).altKey
      ) {
        const href = link.getAttribute("href");
        if (!href) return;
        const hash = new URL(href, location.href).hash;
        const note = revealNote(hash);
        if (!note) return;
        event.preventDefault();
        await navigate(hash);
        if (signal.aborted) return;
        note.scrollIntoView({
          block: "start",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
        revealNote(hash, true);
      }
    },
    { signal },
  );
  window.addEventListener("hashchange", () => revealNote(location.hash), {
    signal,
  });
  revealNote(location.hash);
  setupLiveLearningMap(root, signal);
}

document.addEventListener("astro:page-load", setupLearning);
document.addEventListener("astro:before-swap", () => controller?.abort());
