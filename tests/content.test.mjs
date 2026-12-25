import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { inspectContent } from "../scripts/check-content.mjs";
import { contentDirectory, chapterDirectoryId, chapterSection } from "../src/lib/content-paths.mjs";
async function fixture(t, files) {
  const root = await mkdtemp(path.join(tmpdir(), "xingyun-blog-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const name of ["posts", "books"]) await mkdir(path.join(root, name));
  for (const [name, data] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, "---\n" + data + "\n---\n正文\n");
  }
  return root;
}
test("文章地址只取上一级目录名，兼容中文、Windows 路径和不同正文文件名", () => {
  assert.equal(contentDirectory("分类/Docker排障/index.md"), "Docker排障");
  assert.equal(contentDirectory("分类\\Docker排障\\正文.md"), "Docker排障");
  assert.equal(contentDirectory("移动分类/Docker排障/其他名字.md"), "Docker排障");
  assert.throws(() => contentDirectory("post.md"), /独立目录/);
  assert.equal(chapterDirectoryId("手册/chapters/01-基础/02-intro/index.md"), "手册/02-intro");
  assert.equal(chapterDirectoryId("手册\\chapters\\02-intro\\index.md"), "手册/02-intro");
});
test("章节分组取目录名，标题去掉数字前缀，支持未分组章节", () => {
  assert.deepEqual(
    chapterSection({ filePath: "src/content/books/a/chapters/01-基础/intro/index.md" }),
    { id: "01-基础", title: "基础" },
  );
  assert.deepEqual(chapterSection({ filePath: "a\\chapters\\intro\\index.md" }), {
    id: "chapters",
    title: "章节",
  });
});
test("不同分类的同名文章目录会报错，旧链接字段不能覆盖目录规则", async (t) => {
  const root = await fixture(t, {
    "posts/a/index.md": "title: 第一篇\nslug: old-one",
    "posts/category/a/index.md": "title: 第二篇\nslug: old-two",
  });
  assert.match((await inspectContent(root)).join("\n"), /重复的目录链接/);
});
test("无需填写链接字段，文章必须有独立目录且每个目录只能有一篇正文", async (t) => {
  const valid = await fixture(t, {
    "posts/中文目录/index.md": "title: 标题",
    "posts/category/another/正文.md": "title: 另一篇",
  });
  assert.deepEqual(await inspectContent(valid), []);
  const flat = await fixture(t, { "posts/post.md": "title: 标题" });
  assert.match((await inspectContent(flat)).join("\n"), /独立目录/);
  const duplicate = await fixture(t, {
    "posts/a/index.md": "title: 标题",
    "posts/a/another.md": "title: 另一篇",
  });
  assert.match((await inspectContent(duplicate)).join("\n"), /重复的目录链接/);
});
test("译文发布需要来源，草稿允许保留编辑占位信息", async (t) => {
  const root = await fixture(t, { "posts/a/index.md": "title: 标题\ntype: translation" });
  assert.match((await inspectContent(root)).join("\n"), /原作来源/);
  await writeFile(
    path.join(root, "posts/a/index.md"),
    "---\ntitle: 填写标题\ntype: translation\ndraft: true\n---\n正文",
  );
  assert.deepEqual(await inspectContent(root), []);
});
test("两本书可以各有 intro 章节，同一本书的章节顺序不可重复", async (t) => {
  const root = await fixture(t, {
    "books/a/book.md": "title: 图书一",
    "books/b/book.md": "title: 图书二",
    "books/a/chapters/intro/index.md": "title: 第一章\norder: 1",
    "books/b/chapters/intro/index.md": "title: 第一章\norder: 1",
  });
  assert.deepEqual(await inspectContent(root), []);
  const duplicate = path.join(root, "books/a/chapters/next/index.md");
  await mkdir(path.dirname(duplicate), { recursive: true });
  await writeFile(duplicate, "---\ntitle: 下一章\norder: 1\n---\n");
  assert.match((await inspectContent(root)).join("\n"), /章节顺序/);
});
test("同一本书不同分组的章节目录不能同名", async (t) => {
  const root = await fixture(t, {
    "books/a/book.md": "title: 图书",
    "books/a/chapters/基础/intro/index.md": "title: 起步\norder: 1",
    "books/a/chapters/实践/intro/index.md": "title: 实践\norder: 2",
  });
  assert.match((await inspectContent(root)).join("\n"), /重复的目录链接「a\/intro」/);
});
test("章节所在目录必须有对应的图书介绍", async (t) => {
  const root = await fixture(t, {
    "books/missing/chapters/intro/index.md": "title: 起步\norder: 1",
  });
  assert.match((await inspectContent(root)).join("\n"), /所属图书不存在「missing」/);
});
