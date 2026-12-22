import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { inspectContent } from "../scripts/check-content.mjs";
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
test("移动文件后固定地址仍保持唯一，防止内容被覆盖", async (t) => {
  const root = await fixture(t, {
    "posts/a.md": "slug: stable",
    "posts/moved/b.md": "slug: stable",
  });
  assert.match((await inspectContent(root)).join("\n"), /重复的固定链接/);
});
test("译文发布需要来源，草稿允许保留编辑占位信息", async (t) => {
  const root = await fixture(t, { "posts/a.md": "slug: a\ntitle: 标题\ntype: translation" });
  assert.match((await inspectContent(root)).join("\n"), /原作来源/);
  await writeFile(
    path.join(root, "posts/a.md"),
    "---\nslug: a\ntitle: 填写标题\ntype: translation\ndraft: true\n---\n正文",
  );
  assert.deepEqual(await inspectContent(root), []);
});
test("两本书可以各有 intro 章节，同一本书的章节顺序不可重复", async (t) => {
  const root = await fixture(t, {
    "books/a/book.md": "slug: a",
    "books/b/book.md": "slug: b",
    "books/a/chapters/intro/index.md": "book: a\nslug: intro\norder: 1",
    "books/b/chapters/intro/index.md": "book: b\nslug: intro\norder: 1",
  });
  assert.deepEqual(await inspectContent(root), []);
  const duplicate = path.join(root, "books/a/chapters/next/index.md");
  await mkdir(path.dirname(duplicate), { recursive: true });
  await writeFile(duplicate, "---\nbook: a\nslug: next\norder: 1\n---\n");
  assert.match((await inspectContent(root)).join("\n"), /章节顺序/);
});
