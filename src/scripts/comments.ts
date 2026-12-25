import { resolveCategory } from "../lib/giscus";

const origin = "https://giscus.app";
const configurations = new Map<string, Promise<{ repoId: string; categoryId: string }>>();

function configuration(section: HTMLElement) {
  const { repo = "", repoId = "", category = "", categoryId = "" } = section.dataset;
  if (repoId && categoryId) return Promise.resolve({ repoId, categoryId });
  const key = `${repo}:${category}`;
  let pending = configurations.get(key);
  if (!pending) {
    pending = fetch(`${origin}/api/discussions/categories?repo=${encodeURIComponent(repo)}`, {
      signal: AbortSignal.timeout(12000),
      credentials: "omit",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Giscus configuration is unavailable");
        return resolveCategory(await response.json(), category);
      })
      .catch((error) => {
        configurations.delete(key);
        throw error;
      });
    configurations.set(key, pending);
  }
  return pending;
}

export function setupComments(signal: AbortSignal) {
  const section = document.querySelector<HTMLElement>("[data-comments]");
  if (!section) return;
  const container = section.querySelector<HTMLElement>(".giscus")!;
  const content = section.querySelector<HTMLElement>(".comments-content")!;
  const status = section.querySelector<HTMLElement>(".comments-status")!;
  const retry = section.querySelector<HTMLButtonElement>(".comments-retry")!;
  let loading = false;
  let widget: import("giscus").GiscusWidget | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const themeURL = () => {
    const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    return new URL(`/giscus/${theme}.css`, location.origin).href;
  };
  const frame = () => widget?.iframeRef;
  const sendTheme = () => {
    widget?.setAttribute("theme", themeURL());
  };
  const failed = () => {
    clearTimeout(timeout);
    loading = false;
    content.setAttribute("aria-busy", "false");
    status.hidden = false;
    status.textContent = "留言页暂时没有加载成功。稍后再试，或点击上方链接到 GitHub 交流。";
    retry.hidden = false;
    container.hidden = true;
  };
  const ready = () => {
    clearTimeout(timeout);
    loading = false;
    content.setAttribute("aria-busy", "false");
    status.hidden = true;
    retry.hidden = true;
    container.hidden = false;
    frame()?.setAttribute("title", "纸边留言 · GitHub 评论");
  };

  async function load() {
    if (signal.aborted || loading) return;
    loading = true;
    content.setAttribute("aria-busy", "true");
    container.replaceChildren();
    container.hidden = false;
    status.hidden = false;
    status.textContent = "正在翻开留言页…";
    retry.hidden = true;
    try {
      const [config] = await Promise.all([configuration(section!), import("giscus")]);
      if (signal.aborted) return;
      widget = document.createElement("giscus-widget");
      const attributes = {
        repo: section!.dataset.repo!,
        repoid: config.repoId,
        category: section!.dataset.category!,
        categoryid: config.categoryId,
        mapping: "specific",
        term: section!.dataset.term!,
        strict: "1",
        reactionsenabled: "1",
        emitmetadata: "0",
        inputposition: "top",
        theme: themeURL(),
        lang: "zh-CN",
        loading: "eager",
      };
      for (const [name, value] of Object.entries(attributes)) {
        widget.setAttribute(name, value);
      }
      timeout = setTimeout(failed, 20000);
      container.append(widget);
    } catch {
      if (!signal.aborted) failed();
    }
  }

  // Check both sender and origin; other frames cannot control this comment section.
  window.addEventListener(
    "message",
    (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== frame()?.contentWindow) return;
      const data = event.data?.giscus;
      if (!data || typeof data !== "object") return;
      if (typeof data.error === "string" && !data.error.includes("Discussion not found")) {
        failed();
      } else if (typeof data.resizeHeight === "number") {
        ready();
      }
    },
    { signal },
  );
  retry.addEventListener("click", load, { signal });
  const themeObserver = new MutationObserver(sendTheme);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        void load();
      }
    },
    { rootMargin: "300px" },
  );
  observer.observe(section);
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      themeObserver.disconnect();
      clearTimeout(timeout);
      // Disconnecting the official component also removes its message listener.
      container.replaceChildren();
      widget = undefined;
    },
    { once: true },
  );
}
