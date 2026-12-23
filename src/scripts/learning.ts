function setupLearning() {
  const root = document.querySelector<HTMLElement>("[data-learning]");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "true";
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const layers = [...root.querySelectorAll<HTMLElement>("[data-branch]")];
  const details = [...root.querySelectorAll<HTMLElement>("[data-detail]")];
  const nodes = [...root.querySelectorAll<HTMLButtonElement>("[data-node]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let selected: HTMLButtonElement | undefined;
  let paused = reduced.matches;
  const highlight = (topic?: string) =>
    layers.forEach((layer) => {
      layer.classList.toggle("is-dimmed", !!topic && layer.dataset.topic !== topic);
      layer.classList.toggle("is-highlighted", !!topic && layer.dataset.topic === topic);
    });
  const close = () => {
    details.forEach((detail) => (detail.hidden = true));
    nodes.forEach((node) => node.setAttribute("aria-expanded", "false"));
  };
  close();
  nodes.forEach((node) => {
    const topic = node.closest<HTMLElement>("[data-topic]")?.dataset.topic;
    node.addEventListener("pointerenter", () => highlight(topic), options);
    node.addEventListener("pointerleave", () => highlight(), options);
    node.addEventListener("focus", () => highlight(topic), options);
    node.addEventListener("blur", () => highlight(), options);
    node.addEventListener(
      "click",
      () => {
        close();
        selected = node;
        const detail = details.find((entry) => entry.dataset.detail === node.dataset.node);
        if (!detail) return;
        detail.hidden = false;
        node.setAttribute("aria-expanded", "true");
        detail.focus({ preventScroll: true });
        detail.scrollIntoView({
          behavior: reduced.matches ? "instant" : "smooth",
          block: "nearest",
        });
      },
      options,
    );
  });
  root.querySelectorAll<HTMLButtonElement>("[data-close]").forEach((button) =>
    button.addEventListener(
      "click",
      () => {
        close();
        selected?.focus();
      },
      options,
    ),
  );
  root.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        close();
        selected?.focus();
      }
    },
    options,
  );
  root.querySelectorAll<HTMLButtonElement>("[data-filter]").forEach((button) =>
    button.addEventListener(
      "click",
      () => {
        const filter = button.dataset.filter!;
        root
          .querySelectorAll("[data-filter]")
          .forEach((entry) => entry.setAttribute("aria-pressed", String(entry === button)));
        const groups: Record<string, string[]> = {
          active: ["watching", "in-progress", "settling"],
          paused: ["paused"],
          archived: ["completed", "frozen"],
          frozen: ["frozen"],
        };
        layers.forEach(
          (layer) =>
            (layer.hidden = filter !== "all" && !groups[filter]?.includes(layer.dataset.status!)),
        );
        close();
        highlight();
        root.querySelector("[data-result]")!.textContent =
          layers.filter((layer) => !layer.hidden).length + " 个探索节点";
      },
      options,
    ),
  );
  root
    .querySelector<HTMLInputElement>("[data-history]")
    ?.addEventListener(
      "change",
      (event) => root.classList.toggle("hide-history", !(event.target as HTMLInputElement).checked),
      options,
    );
  const plane = root.querySelector<HTMLElement>(".roadmap-plane")!;
  const svgs = [...plane.querySelectorAll<SVGSVGElement>("svg")];
  const viewport = root.querySelector<HTMLElement>(".roadmap-scroll")!;
  root.querySelector<HTMLInputElement>("[data-zoom]")?.addEventListener(
    "input",
    (event) => {
      const zoom = Number((event.target as HTMLInputElement).value) / 100;
      const fit = Math.max(viewport.clientWidth, Math.min(Number(plane.dataset.width), 960));
      plane.style.width = fit * zoom + "px";
      root.querySelector("[data-scale]")!.textContent = Math.round(zoom * 100) + "%";
    },
    options,
  );
  const motionButton = root.querySelector<HTMLButtonElement>("[data-motion]")!;
  const applyMotion = () => {
    root.classList.toggle("motion-paused", paused);
    motionButton.disabled = reduced.matches;
    motionButton.textContent = reduced.matches ? "静态显示" : paused ? "播放动画" : "暂停动画";
    motionButton.setAttribute("aria-pressed", String(paused));
    svgs.forEach((svg) =>
      paused || reduced.matches ? svg.pauseAnimations() : svg.unpauseAnimations(),
    );
  };
  applyMotion();
  motionButton.addEventListener(
    "click",
    () => {
      paused = !paused;
      applyMotion();
    },
    options,
  );
  reduced.addEventListener(
    "change",
    () => {
      paused = reduced.matches;
      applyMotion();
    },
    options,
  );
  const scroll = root.querySelector<HTMLElement>(".roadmap-scroll")!;
  scroll.addEventListener(
    "pointermove",
    (event) => {
      if (paused || reduced.matches || event.pointerType !== "mouse") return;
      const rect = scroll.getBoundingClientRect();
      root.style.setProperty(
        "--pan-x",
        ((event.clientX - rect.left) / rect.width - 0.5) * 16 + "px",
      );
      root.style.setProperty(
        "--pan-y",
        ((event.clientY - rect.top) / rect.height - 0.5) * 10 + "px",
      );
    },
    options,
  );
  scroll.addEventListener(
    "pointerleave",
    () => {
      root.style.setProperty("--tilt-x", "0px");
      root.style.setProperty("--tilt-y", "0px");
    },
    options,
  );
  document.addEventListener("astro:before-swap", () => controller.abort(), { once: true });
}
document.addEventListener("astro:page-load", setupLearning);
