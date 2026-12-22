const labels = {
  bash: "Bash",
  sh: "Shell",
  shell: "Shell",
  zsh: "Zsh",
  shellscript: "Shell",
  powershell: "PowerShell",
  ps1: "PowerShell",
  console: "终端输出",
  js: "JavaScript",
  javascript: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  jsx: "JSX",
  tsx: "TSX",
  python: "Python",
  py: "Python",
  python3: "Python",
  go: "Go",
  golang: "Go",
  rust: "Rust",
  rs: "Rust",
  java: "Java",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  ruby: "Ruby",
  php: "PHP",
  docker: "Dockerfile",
  dockerfile: "Dockerfile",
  yaml: "YAML",
  yml: "YAML",
  k8s: "YAML",
  json: "JSON",
  jsonc: "JSONC",
  toml: "TOML",
  ini: "INI",
  nginx: "Nginx",
  sql: "SQL",
  html: "HTML",
  xml: "XML",
  css: "CSS",
  scss: "SCSS",
  vue: "Vue",
  svelte: "Svelte",
  astro: "Astro",
  markdown: "Markdown",
  md: "Markdown",
  diff: "Diff",
  text: "纯文本",
  txt: "纯文本",
  plaintext: "纯文本",
};

function metadata(raw = "") {
  const title = raw.match(/\btitle=(?:"([^"]*)"|'([^']*)'|([^\s]+))/);
  const ranges =
    raw
      .match(/\{([\d,\s-]+)\}/)?.[1]
      .split(",")
      .map((range) => {
        const [start, end = start] = range.trim().split("-").map(Number);
        return [start, end];
      }) ?? [];
  return {
    title: title?.[1] ?? title?.[2] ?? title?.[3],
    numbers: /\bline-numbers\b/.test(raw),
    ranges,
  };
}
const element = (tagName, properties, children) => ({
  type: "element",
  tagName,
  properties,
  children,
});
const text = (value) => ({ type: "text", value });

/** Build-time decoration: no syntax engine or grammar downloads in the browser. */
export function codeBlocks() {
  let config;
  return {
    name: "blog-code-blocks",
    preprocess(_code, options) {
      config = metadata(options.meta?.__raw);
    },
    pre(node) {
      node.properties.tabIndex = 0;
      node.properties.ariaLabel =
        (labels[this.options.lang] ?? this.options.lang) + "代码，可横向滚动";
    },
    line(node, line) {
      node.properties["data-line"] = String(line);
      if (config.ranges.some(([start, end]) => line >= start && line <= end)) {
        this.addClassToHast(node, "highlighted-line");
      }
    },
    root(root) {
      const language = labels[this.options.lang] ?? this.options.lang;
      const header = [element("span", { className: ["code-language"] }, [text(language)])];
      if (config.title)
        header.push(element("span", { className: ["code-filename"] }, [text(config.title)]));
      header.push(
        element("div", { className: ["code-actions"], hidden: true }, [
          element(
            "button",
            {
              type: "button",
              className: ["code-wrap"],
              ariaPressed: "false",
              ariaLabel: "开启代码自动换行",
            },
            [text("换行")],
          ),
          element("button", { type: "button", className: ["code-copy"], ariaLabel: "复制代码" }, [
            text("复制"),
          ]),
          element(
            "span",
            { className: ["sr-only", "code-status"], role: "status", ariaLive: "polite" },
            [],
          ),
        ]),
      );
      root.children = [
        element(
          "figure",
          {
            className: ["code-block"],
            "data-language": this.options.lang,
            ...(config.numbers ? { "data-line-numbers": "" } : {}),
          },
          [
            element(
              "figcaption",
              { className: ["code-toolbar"], "data-pagefind-ignore": "" },
              header,
            ),
            ...root.children,
          ],
        ),
      ];
      return root;
    },
  };
}
