import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { parse } from "parse5";

export async function inspectBuild(directory = "dist") {
  const root = path.resolve(directory);
  const documents = new Map();
  const pages = [];
  const origin = "https://build.invalid";

  async function documentAt(file) {
    if (documents.has(file)) return documents.get(file);
    const document = { ids: new Set(), links: [], headings: 0, language: undefined };
    const tree = parse(await readFile(file, "utf8"));
    function visit(node) {
      const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
      if (attrs.id) document.ids.add(attrs.id);
      if (node.tagName === "html") document.language = attrs.lang;
      if (node.tagName === "h1") document.headings++;
      for (const name of ["href", "src"]) {
        if (attrs[name]) document.links.push(attrs[name]);
      }
      for (const child of node.childNodes ?? []) visit(child);
    }
    visit(tree);
    documents.set(file, document);
    return document;
  }

  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "pagefind") await walk(file);
      } else if (entry.name.endsWith(".html")) pages.push(file);
    }
  }
  await walk(root);

  for (const file of pages) {
    const document = await documentAt(file);
    const relative = path.relative(root, file);
    assert.equal(document.language, "zh-CN", "页面语言应为中文：" + relative);
    assert.equal(document.headings, 1, "页面应只有一个主标题：" + relative);
    const base = new URL("/" + relative.split(path.sep).map(encodeURIComponent).join("/"), origin);
    for (const href of document.links) {
      let url;
      try {
        url = new URL(href, base);
      } catch {
        throw new Error(`链接格式不正确：${relative} → ${href}`);
      }
      if (url.origin !== origin) continue;
      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        throw new Error(`链接编码不正确：${relative} → ${href}`);
      }
      let target = path.resolve(root, "." + pathname);
      assert.ok(target === root || target.startsWith(root + path.sep), "路径应位于站点目录内");
      try {
        if ((await stat(target)).isDirectory()) target = path.join(target, "index.html");
        await stat(target);
      } catch {
        throw new Error(`站内资源不存在：${relative} → ${href}`);
      }
      if (!url.hash || !/\.(?:html|svg)$/.test(target)) continue;
      let fragment;
      try {
        fragment = decodeURIComponent(url.hash.slice(1).split(":~:")[0]);
      } catch {
        throw new Error(`锚点编码不正确：${relative} → ${href}`);
      }
      if (fragment) {
        const linked = await documentAt(target);
        assert.ok(linked.ids.has(fragment), `站内锚点不存在：${relative} → ${href}`);
      }
    }
  }

  const index = JSON.parse(await readFile(path.join(root, "pagefind/pagefind-entry.json"), "utf8"));
  assert.ok(
    Object.keys(index.languages).some((lang) => lang.startsWith("zh")),
    "应生成中文搜索索引",
  );
  const rss = await readFile(path.join(root, "rss.xml"), "utf8");
  assert.ok(/<rss[\s>]/.test(rss) && rss.includes("<channel>"), "应生成 RSS 订阅源");
  return { pages: pages.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { pages } = await inspectBuild(process.argv[2]);
  process.stdout.write(
    `产物检查通过：${pages} 个页面，中文搜索索引、标题、站内资源和锚点均有效。\n`,
  );
}
