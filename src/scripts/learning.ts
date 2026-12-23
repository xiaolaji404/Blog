let cleanup: (() => void) | undefined;
let setupId = 0;

async function setupLearning() {
  const currentSetup = ++setupId;
  cleanup?.();
  const host = document.querySelector<HTMLElement>("[data-scene]");
  if (!host) return;
  try {
    const { createLearningScene } = await import("./learning-scene");
    if (!host.isConnected || currentSetup !== setupId) return;
    cleanup = createLearningScene(host, JSON.parse(host.dataset.branches || "[]"));
    host.dataset.ready = "true";
  } catch (error) {
    console.error("学习路线场景初始化失败", error);
    host.dataset.fallback = "true";
  }
}

document.addEventListener("astro:page-load", setupLearning);
document.addEventListener("astro:before-swap", () => {
  setupId++;
  cleanup?.();
  cleanup = undefined;
});
