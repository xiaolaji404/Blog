import test from "node:test";
import assert from "node:assert/strict";
import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";
import config from "../astro.config.mjs";

const renderer = await createSatteriMarkdownProcessor({
  syntaxHighlight: "shiki",
  shikiConfig: config.markdown.shikiConfig,
});
const fence = (language, source, meta = "") =>
  "```" + language + " " + meta + "\n" + source + "\n```";

test("常见程序与配置语言生成亮暗两套高亮，不依赖浏览器语法库", async () => {
  const samples = {
    bash: 'echo "$HOME"',
    dockerfile: "FROM ubuntu:22.04\nRUN echo hello",
    yaml: "apiVersion: v1\nkind: Pod",
    json: '{"enabled": true}',
    python: 'def greet(name):\n    return f"Hello {name}"',
    go: 'package main\nfunc main() { println("hello") }',
    javascript: 'const greet = (name) => "Hello " + name;',
    typescript: "const count: number = 1;",
    rust: 'fn main() { println!("hello"); }',
    sql: "SELECT name FROM users WHERE enabled = true;",
    nginx: "server { listen 8080; }",
    powershell: 'Write-Output "$env:PATH"',
  };
  for (const [language, source] of Object.entries(samples)) {
    const { code } = await renderer.render(fence(language, source));
    assert.match(code, /class="code-block"/, language);
    assert.match(code, /--shiki-light:/, language);
    assert.match(code, /--shiki-dark:/, language);
    assert.ok((code.match(/--shiki-light:/g) || []).length > 1, language + " 应有语法着色");
    assert.ok(!code.includes("<script"), language);
  }
});

test("代码标题安全转义，行号与重点行有效，未知语言回退为纯文本", async () => {
  const { code } = await renderer.render(
    fence(
      "python3",
      'print("<script>你好</script>")\nprint(2)',
      'title="<img src=x>" line-numbers {2}',
    ),
  );
  assert.match(code, /&lt;img src=x[\s\S]*code-filename|code-filename[\s\S]*&lt;img src=x/);
  assert.ok(!code.includes("<img"));
  assert.ok(!code.includes("<script>"));
  assert.match(code, /data-line-numbers/);
  assert.match(code, /class="line highlighted-line" data-line="2"/);
  assert.match(code, /Python/);
  const plain = await renderer.render(fence("not-a-real-language", "<script>alert(1)</script>"));
  assert.match(plain.code, /纯文本/);
  assert.ok(!plain.code.includes("<script>"));
  assert.match(plain.code, /class="code-block"/);
});
