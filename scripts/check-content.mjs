import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import { contentDirectory, chapterDirectoryId } from "../src/lib/content-paths.mjs";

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
            (collection === "chapters" &&
              item.name === "index.md" &&
              file.split(path.sep).includes("chapters")))
        ) {
          try {
            const text = await readFile(file, "utf8");
            const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
            if (!match) throw new Error("缺少文章头部信息。");
            const data = parse(match[1]);
            if (!data || typeof data !== "object") throw new Error("文章头部必须是键值信息。");
            const relative = path.relative(roots[collection], file);
            const id =
              collection === "chapters" ? chapterDirectoryId(relative) : contentDirectory(relative);
            entries[collection].push({ file, data, id });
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
    for (const { file, data, id } of entries[collection]) {
      if (seen.has(id)) errors.push(file + "：重复的目录链接「" + id + "」，请使用不同的目录名。");
      seen.add(id);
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
  const books = new Set(entries.books.map((book) => book.id));
  const chapterOrders = new Set();
  for (const { file, data, id } of entries.chapters) {
    const book = id.split("/")[0];
    if (!books.has(book)) errors.push(file + "：所属图书不存在「" + book + "」，请添加 book.md。");
    const key = book + "/" + data.order;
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
