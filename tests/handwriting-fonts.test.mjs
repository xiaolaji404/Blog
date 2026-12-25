import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { collectFontCharacters, prepareHandwritingFonts } from "../scripts/handwriting-fonts.mjs";

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "blog-handwriting-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "src/content"), { recursive: true });
  return root;
}

test("字库包含页面、嵌套文章和动态日期所需字符，跳过图片", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "src/page.astro"), "学习手记");
  await writeFile(path.join(root, "src/content/post.md"), "正文：鹜");
  await writeFile(path.join(root, "src/content/image.png"), Buffer.from([255, 254, 0]));
  const text = await collectFontCharacters(path.join(root, "src"));
  for (const character of "学习手记正文鹜2027-01-01abc") assert.ok(text.includes(character));
  assert.equal(new Set(text).size, [...text].length);
  assert.ok(!text.includes("�"));
});

test("生成可用的本地字体，复用缓存并为新增文章补字", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "src/content/post.md"), "手写风格");
  const first = await prepareHandwritingFonts(root);
  const font = path.join(root, ".astro/handwriting/regular.woff2");
  assert.equal((await readFile(font)).subarray(0, 4).toString(), "wOF2");
  assert.ok(first.regularBytes < 100_000);
  const before = (await stat(font)).mtimeMs;
  assert.deepEqual(await prepareHandwritingFonts(root), first);
  assert.equal((await stat(font)).mtimeMs, before);
  await writeFile(path.join(root, "src/content/new.md"), "鹜");
  const next = await prepareHandwritingFonts(root);
  assert.notEqual(next.hash, first.hash);
  assert.ok(next.characters > first.characters);
});
