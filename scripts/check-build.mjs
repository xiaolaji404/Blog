import { readdir, readFile, stat, access } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const root = path.resolve(process.argv[2] || "dist");
let pages = 0;
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "pagefind") await walk(file);
    } else if (entry.name.endsWith(".html")) {
      pages++;
      const html = await readFile(file, "utf8");
      assert.ok(html.includes('lang="zh-CN"'), "页面语言应为中文：" + file);
      assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, "页面应只有一个主标题：" + file);
      for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
        const href = match[1];
        if (!href.startsWith("/") || href.startsWith("//")) continue;
        const name = decodeURIComponent(href.split(/[?#]/)[0]);
        if (!name) continue;
        const target = path.resolve(root, "." + name);
        assert.ok(target === root || target.startsWith(root + path.sep), "路径应位于站点目录内");
        try {
          const info = await stat(target);
          if (info.isDirectory()) await access(path.join(target, "index.html"));
        } catch {
          throw new Error("站内资源不存在：" + path.relative(root, file) + " → " + href);
        }
      }
    }
  }
}
await walk(root);
const index = JSON.parse(await readFile(path.join(root, "pagefind/pagefind-entry.json"), "utf8"));
assert.ok(
  Object.keys(index.languages).some((lang) => lang.startsWith("zh")),
  "应生成中文搜索索引",
);
const rss = await readFile(path.join(root, "rss.xml"), "utf8");
assert.ok(rss.includes("高并发系统的常见指标"), "RSS 应包含已迁入文章");
process.stdout.write("产物检查通过：" + pages + " 个页面，中文搜索索引、标题和站内资源均有效。\n");
