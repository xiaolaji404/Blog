import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";

export async function inspectContent(root = "src/content") {
  const errors = [];
  const entries = {};
  const roots = {
    posts: path.join(root, "posts"),
    books: path.join(root, "books"),
    chapters: path.join(root, "books"),
  };
  for (const collection of ["posts", "books", "chapters"]) {
    entries[collection] = [];
    async function walk(directory) {
      for (const item of await readdir(directory, { withFileTypes: true })) {
        const file = path.join(directory, item.name);
        if (item.isDirectory()) await walk(file);
        else if (
          /^[^_].*\.md$/.test(item.name) &&
          (collection === "posts" ||
            (collection === "books" && item.name === "book.md") ||
            (collection === "chapters" && file.split(path.sep).includes("chapters")))
        ) {
          try {
            const text = await readFile(file, "utf8");
            const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
            if (!match) throw new Error("缺少文章头部信息。");
            const data = parse(match[1]);
            if (!data || typeof data !== "object") throw new Error("文章头部必须是键值信息。");
            entries[collection].push({ file, data });
          } catch (error) {
            errors.push(file + "：" + error.message);
          }
        }
      }
    }
    await walk(roots[collection]);
  }
  for (const collection of Object.keys(entries)) {
    const seen = new Set();
    for (const { file, data } of entries[collection]) {
      if (typeof data.slug !== "string" || !data.slug.trim()) {
        errors.push(file + "：请填写固定 slug。");
        continue;
      }
      const key = collection === "chapters" ? data.book + "/" + data.slug : data.slug;
      if (seen.has(key)) errors.push(file + "：重复的固定链接「" + key + "」。");
      seen.add(key);
      if (!data.draft) {
        if (
          /填写|__TITLE__|example\.com/.test(
            JSON.stringify({
              title: data.title,
              description: data.description,
              source: data.source,
            }),
          )
        )
          errors.push(file + "：请在发布前替换模板信息。");
        if (collection === "posts" && data.type && data.type !== "original" && !data.source)
          errors.push(file + "：译文与解读需要原作来源。");
      }
    }
  }
  const books = new Map(entries.books.map((book) => [book.data.slug, book]));
  const chapterOrders = new Set();
  for (const { file, data } of entries.chapters) {
    if (!books.has(data.book)) errors.push(file + "：所属图书不存在「" + data.book + "」。");
    const key = data.book + "/" + data.order;
    if (chapterOrders.has(key)) errors.push(file + "：同一本书的章节顺序不能重复。");
    chapterOrders.add(key);
  }
  return errors;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const errors = await inspectContent();
  if (errors.length) {
    process.stderr.write(errors.join("\n") + "\n");
    process.exitCode = 1;
  } else process.stdout.write("内容校验通过。\n");
}
