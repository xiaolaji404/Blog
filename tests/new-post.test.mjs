import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { inspectContent } from "../scripts/check-content.mjs";

const run = promisify(execFile);
const script = fileURLToPath(new URL("../scripts/new-post.mjs", import.meta.url));
async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "blog-new-post-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const name of ["src/content/posts", "src/content/books", "templates"])
    await mkdir(path.join(root, name), { recursive: true });
  await writeFile(
    path.join(root, "templates/post.md"),
    await readFile(new URL("../templates/post.md", import.meta.url)),
  );
  return root;
}

test("仅填写标题即可创建无链接字段的文章草稿，并阻止重复创建", async (t) => {
  const root = await fixture(t);
  await run(process.execPath, [script, "一次 Docker 排查？"], { cwd: root });
  const file = path.join(root, "src/content/posts/一次-Docker-排查/index.md");
  const text = await readFile(file, "utf8");
  assert.match(text, /title: "一次 Docker 排查？"/);
  assert.doesNotMatch(text, /slug:/);
  assert.deepEqual(await inspectContent(path.join(root, "src/content")), []);
  await assert.rejects(
    run(process.execPath, [script, "一次 Docker 排查？"], { cwd: root }),
    /已有同名文章目录/,
  );
  assert.equal(await readFile(file, "utf8"), text);
});

test("兼容命令转发的分隔符，可指定目录和译文类型，目录参数不能越界", async (t) => {
  const root = await fixture(t);
  await run(
    process.execPath,
    [script, "--", "翻译笔记", "--dir", "translated-notes", "--type", "translation"],
    { cwd: root },
  );
  const text = await readFile(
    path.join(root, "src/content/posts/translated-notes/index.md"),
    "utf8",
  );
  assert.match(text, /type: translation/);
  assert.match(text, /source:/);
  assert.doesNotMatch(text, /slug:/);
  await assert.rejects(
    run(process.execPath, [script, "越界", "--dir", "../outside"], { cwd: root }),
    /用法/,
  );
});
