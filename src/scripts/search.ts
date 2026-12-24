let cleanup: (() => void) | undefined;

async function setupSearch() {
  cleanup?.();
  cleanup = undefined;
  const element = document.querySelector<HTMLElement>("#search");
  if (!element) return;

  const controller = new AbortController();
  const { signal } = controller;
  const pathname = location.pathname;
  let ui: import("@pagefind/default-ui").PagefindUI | undefined;
  let input: HTMLInputElement | null = null;
  cleanup = () => {
    controller.abort();
    // Clear the UI's pending debounced search before destroying its component.
    if (input) {
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    queueMicrotask(() => ui?.destroy());
  };

  try {
    const [response, { PagefindUI }] = await Promise.all([
      fetch("/pagefind/pagefind-entry.json", { signal }),
      import("@pagefind/default-ui"),
    ]);
    if (!response.ok) throw new Error("Search index unavailable");
    await response.json();
    if (signal.aborted || !element.isConnected) return;
    element.replaceChildren();
    ui = new PagefindUI({
      element,
      bundlePath: "/pagefind/",
      showImages: false,
      showSubResults: true,
      translations: {
        placeholder: "搜索博客与章节",
        clear_search: "清除",
        search_label: "搜索本站",
        load_more: "加载更多",
        zero_results: "没有找到 [SEARCH_TERM] 的相关结果",
        one_result: "找到 1 条相关结果",
        many_results: "找到 [COUNT] 条相关结果",
      },
    });
    input = element.querySelector<HTMLInputElement>("input");
    const syncURL = (term: string) => {
      if (signal.aborted || !element.isConnected || location.pathname !== pathname) return;
      const url = new URL(location.href);
      term ? url.searchParams.set("q", term) : url.searchParams.delete("q");
      history.replaceState(history.state, "", url);
    };
    element.addEventListener("input", () => syncURL(input?.value ?? ""), { signal });
    element.addEventListener(
      "click",
      (event) => {
        if ((event.target as Element).closest(".pagefind-ui__search-clear")) syncURL("");
      },
      { signal },
    );
    const query = new URLSearchParams(location.search).get("q");
    if (input && query) {
      input.value = query;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  } catch {
    if (signal.aborted || !element.isConnected) return;
    element.innerHTML =
      '<p class="empty-state" role="status">搜索暂时不可用，请稍后再试。也可以<a href="/posts/">浏览全部博客</a>。</p>';
  } finally {
    if (!signal.aborted) element.setAttribute("aria-busy", "false");
  }
}

document.addEventListener("astro:page-load", setupSearch);
document.addEventListener("astro:before-swap", () => {
  cleanup?.();
  cleanup = undefined;
});
