export function setupCodeBlocks(signal: AbortSignal) {
  document.querySelectorAll<HTMLElement>(".code-block").forEach((block) => {
    const code = block.querySelector("pre code");
    const copy = block.querySelector<HTMLButtonElement>(".code-copy");
    const wrap = block.querySelector<HTMLButtonElement>(".code-wrap");
    const status = block.querySelector(".code-status");
    const actions = block.querySelector<HTMLElement>(".code-actions");
    if (!code || !copy || !wrap || !actions) return;
    actions.hidden = false;
    let reset: ReturnType<typeof setTimeout> | undefined;
    copy.addEventListener(
      "click",
      async () => {
        clearTimeout(reset);
        try {
          await navigator.clipboard.writeText(code.textContent ?? "");
          if (signal.aborted) return;
          copy.textContent = "已复制";
          if (status) status.textContent = "代码已复制";
          reset = setTimeout(() => {
            copy.textContent = "复制";
          }, 1800);
        } catch {
          if (signal.aborted) return;
          copy.textContent = "复制失败";
          if (status) status.textContent = "请选中代码后手动复制。";
        }
      },
      { signal },
    );
    wrap.addEventListener(
      "click",
      () => {
        const wrapped = block.dataset.wrap !== "true";
        block.dataset.wrap = String(wrapped);
        wrap.setAttribute("aria-pressed", String(wrapped));
        wrap.setAttribute("aria-label", wrapped ? "关闭代码自动换行" : "开启代码自动换行");
        wrap.textContent = wrapped ? "不换行" : "换行";
      },
      { signal },
    );
    signal.addEventListener("abort", () => clearTimeout(reset), { once: true });
  });
}
