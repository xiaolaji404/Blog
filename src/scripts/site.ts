type Theme = "light" | "dark";
const media = matchMedia("(prefers-color-scheme: dark)");
const readTheme = (): Theme | null => {
  try {
    const value = localStorage.getItem("theme");
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
};
let manual = readTheme();
let theme: Theme = manual ?? (media.matches ? "dark" : "light");
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  const label = theme === "dark" ? "切换为亮色模式" : "切换为暗色模式";
  const button = document.querySelector("#theme-toggle");
  button?.setAttribute("aria-label", label);
  button?.setAttribute("title", label);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", getComputedStyle(document.body).backgroundColor);
}
let pageController: AbortController | undefined;
let tocObserver: IntersectionObserver | undefined;
function setup() {
  pageController?.abort();
  tocObserver?.disconnect();
  pageController = new AbortController();
  const options = { signal: pageController.signal };
  applyTheme();
  document.querySelector("#theme-toggle")?.addEventListener(
    "click",
    () => {
      theme = theme === "light" ? "dark" : "light";
      manual = theme;
      try {
        localStorage.setItem("theme", theme);
      } catch {}
      applyTheme();
    },
    options,
  );
  const menu = document.querySelector("#main-navigation");
  const toggle = document.querySelector("#menu-toggle");
  toggle?.addEventListener(
    "click",
    () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
      menu?.setAttribute("data-open", String(open));
    },
    options,
  );
  const filters = document.querySelectorAll<HTMLButtonElement>("[data-filter]");
  filters.forEach((button) =>
    button.addEventListener(
      "click",
      () => {
        const filter = button.dataset.filter;
        let count = 0;
        filters.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        document.querySelectorAll<HTMLElement>("[data-post-type]").forEach((post) => {
          post.hidden = filter !== "all" && post.dataset.postType !== filter;
          if (!post.hidden) count++;
        });
        const empty = document.querySelector<HTMLElement>("#filter-empty");
        if (empty) empty.hidden = count > 0;
        const counter = document.querySelector("#post-count");
        if (counter) counter.textContent = count + " 篇文章";
      },
      options,
    ),
  );
  document.querySelector<HTMLButtonElement>(".copy-link")?.addEventListener(
    "click",
    async () => {
      const status = document.querySelector(".copy-status");
      try {
        await navigator.clipboard.writeText(location.href.split("#")[0]);
        if (status) status.textContent = "链接已复制";
      } catch {
        if (status) status.textContent = "请从浏览器地址栏复制链接。";
      }
    },
    options,
  );
  document.querySelectorAll<HTMLElement>(".prose pre").forEach((pre) => {
    if (pre.querySelector(".code-copy")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.textContent = "复制";
    button.addEventListener(
      "click",
      async () => {
        try {
          await navigator.clipboard.writeText(pre.querySelector("code")?.textContent ?? "");
          button.textContent = "已复制";
          setTimeout(() => (button.textContent = "复制"), 1500);
        } catch {
          button.textContent = "复制失败";
        }
      },
      options,
    );
    pre.append(button);
  });
  const toc = document.querySelector<HTMLDetailsElement>("#article-toc");
  if (toc && matchMedia("(max-width: 1100px)").matches) toc.open = false;
  const headings = document.querySelectorAll<HTMLElement>("#article-body h2,#article-body h3");
  tocObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          document.querySelectorAll(".toc a").forEach((a) => a.removeAttribute("aria-current"));
          document
            .querySelector(`.toc a[href="#${CSS.escape(entry.target.id)}"]`)
            ?.setAttribute("aria-current", "location");
        }
      }
    },
    { rootMargin: "-10% 0px -65% 0px" },
  );
  headings.forEach((h) => tocObserver?.observe(h));
  const dialog = document.querySelector<HTMLDialogElement>("#image-preview");
  const preview = dialog?.querySelector("img");
  let previousFocus: HTMLElement | null = null;
  dialog?.querySelector("button")?.addEventListener("click", () => dialog.close(), options);
  dialog?.addEventListener(
    "click",
    (event) => {
      if (event.target === dialog) dialog.close();
    },
    options,
  );
  dialog?.addEventListener("close", () => previousFocus?.focus(), options);
  document.querySelectorAll<HTMLImageElement>(".prose img").forEach((image) => {
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", "放大图片：" + image.alt);
    const open = () => {
      if (!dialog || !preview) return;
      previousFocus = image;
      preview.src = image.currentSrc || image.src;
      preview.alt = image.alt;
      dialog.showModal();
    };
    image.addEventListener("click", open, options);
    image.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      },
      options,
    );
  });
}
document.addEventListener("astro:page-load", setup);
document.addEventListener("astro:before-swap", (event) => {
  const next = (event as unknown as { newDocument: Document }).newDocument;
  next.documentElement.dataset.theme = theme;
  pageController?.abort();
  tocObserver?.disconnect();
});
media.addEventListener("change", (event) => {
  if (!manual) {
    theme = event.matches ? "dark" : "light";
    applyTheme();
  }
});
window.addEventListener("storage", (event) => {
  if (event.key === "theme") {
    manual = readTheme();
    theme = manual ?? (media.matches ? "dark" : "light");
    applyTheme();
  }
});
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    location.href = "/search/";
  }
});
