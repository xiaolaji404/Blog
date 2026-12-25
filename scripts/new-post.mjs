import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { contentDirectory } from "../src/lib/content-paths.mjs";
const args = process.argv.slice(2);
if (args[0] === "--") args.shift();
const { values, positionals } = parseArgs({
  args,
  allowPositionals: true,
  options: {
    dir: { type: "string" },
    type: { type: "string", default: "original" },
  },
});
const title = positionals.join(" ").trim();
const directoryName =
  values.dir ?? title.replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "");
if (
  !title ||
  !directoryName ||
  !/^[\p{L}\p{N}_-]+$/u.test(directoryName) ||
  /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(directoryName) ||
  !["original", "translation", "interpretation"].includes(values.type)
) {
  process.stderr.write(
    '用法：pnpm run new -- "博客标题" [--dir my-post] [--type original]\n目录名支持中文、字母、数字、连字符和下划线。\n',
  );
  process.exit(1);
}
const postsDirectory = "src/content/posts";
async function checkDirectories(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await checkDirectories(file);
    else if (/^[^_].*\.md$/.test(entry.name)) {
      if (contentDirectory(path.relative(postsDirectory, file)) === directoryName)
        throw new Error("已有同名文章目录：" + directoryName);
    }
  }
}
await checkDirectories(postsDirectory);
const template = await readFile("templates/post.md", "utf8");
let text = template
  .replace("__TITLE__", JSON.stringify(title))
  .replace("__DATE__", new Date().toISOString())
  .replace("__TYPE__", values.type);
if (values.type !== "original")
  text = text.replace(
    "draft: true",
    "draft: true\nsource:\n  title: 填写原作标题\n  author: 填写原作者\n  url: https://example.com/source\n  kind: article",
  );
const directory = path.join(postsDirectory, directoryName);
await mkdir(directory);
await writeFile(path.join(directory, "index.md"), text, { flag: "wx" });
process.stdout.write("已创建草稿：" + directory + "/index.md\n");
