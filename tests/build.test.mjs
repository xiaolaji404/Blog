import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { inspectBuild } from "../scripts/check-build.mjs";

async function fixture(t, files) {
  const root = await mkdtemp(path.join(tmpdir(), "blog-build-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [name, text] of Object.entries({
    "pagefind/pagefind-entry.json": JSON.stringify({ languages: { "zh-cn": {} } }),
    "rss.xml": '<rss version="2.0"><channel></channel></rss>',
    ...files,
  })) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(
      target,
      name.endsWith(".html") ? `<html lang="zh-CN"><h1>测试</h1>${text}</html>` : text,
    );
  }
  return root;
}

test("解析相对资源、跨页面中文锚点、查询参数与 HTML 实体", async (t) => {
  const root = await fixture(t, {
    "index.html": '<a href="./posts/?from=home&amp;view=all#%E7%AC%94%E8%AE%B0">阅读</a>',
    "posts/index.html": '<h2 id="笔记">笔记</h2><img src="../images/a%20b.svg" />',
    "images/a b.svg": '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  });
  assert.deepEqual(await inspectBuild(root), { pages: 2 });
});

test("缺失的相对资源应使检查失败", async (t) => {
  const root = await fixture(t, { "index.html": '<a href="./missing.html">失效链接</a>' });
  await assert.rejects(inspectBuild(root), /站内资源不存在.*missing/);
});

test("本页与跨页面的缺失锚点都应被发现", async (t) => {
  for (const href of ["#missing", "/other/#missing"]) {
    const root = await fixture(t, {
      "index.html": `<a href="${href}">失效锚点</a>`,
      "other/index.html": "",
    });
    await assert.rejects(inspectBuild(root), /站内锚点不存在/);
  }
});

test("代码示例不是实际链接，外部地址和文本片段无需本地资源", async (t) => {
  const root = await fixture(t, {
    "index.html":
      '<pre>&lt;a href="/missing/"&gt;</pre><a href="https://example.com/">外部</a><a href="mailto:hello@example.com">邮箱</a><a href="#:~:text=测试">文本</a>',
  });
  assert.deepEqual(await inspectBuild(root), { pages: 1 });
});
