import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    slug: { type: "string" },
    topic: { type: "string", default: "engineering" },
    type: { type: "string", default: "original" },
  },
});
const title = positionals.join(" ").trim();
const slug = values.slug;
if (
  !title ||
  !slug ||
  !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
  !["linux", "engineering", "performance"].includes(values.topic) ||
  !["original", "translation", "interpretation"].includes(values.type)
) {
  process.stderr.write(
    '用法：npm run new -- "文章标题" --slug my-post --topic engineering --type original\n',
  );
  process.exit(1);
}
async function checkSlugs(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await checkSlugs(file);
    else if (entry.name.endsWith(".md")) {
      const match = (await readFile(file, "utf8")).match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (match && parse(match[1])?.slug === slug) throw new Error("这个固定链接已存在：" + slug);
    }
  }
}
await checkSlugs("src/content/posts");
const template = await readFile("templates/post.md", "utf8");
let text = template
  .replace("__TITLE__", JSON.stringify(title))
  .replace("__SLUG__", slug)
  .replace("__DATE__", new Date().toISOString())
  .replace("__TOPIC__", values.topic)
  .replace("__TYPE__", values.type);
if (values.type !== "original")
  text = text.replace(
    "draft: true",
    "draft: true\nsource:\n  title: 填写原作标题\n  author: 填写原作者\n  url: https://example.com/source\n  kind: article",
  );
const directory = path.join("src/content/posts", slug);
await mkdir(directory);
await writeFile(path.join(directory, "index.md"), text, { flag: "wx" });
process.stdout.write("已创建草稿：" + directory + "/index.md\n");
