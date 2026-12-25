import test from "node:test";
import assert from "node:assert/strict";
import { discussionTerm, resolveCategory } from "../src/lib/giscus.ts";

test("中文路径编码和尾部斜线保持独立讨论映射", () => {
  const path = "/posts/高并发系统/";
  assert.equal(discussionTerm(encodeURI(path)), path);
  assert.equal(discussionTerm(path.slice(0, -1)), path);
  assert.notEqual(discussionTerm("/posts/a/"), discussionTerm("/posts/ab/"));
  assert.notEqual(discussionTerm("/posts/a/"), discussionTerm("/books/a/chapter/"));
  assert.equal(discussionTerm("/posts/a%2Fb/"), "/posts/a%2Fb/");
  assert.equal(discussionTerm("/posts/%broken/"), "/posts/%broken/");
});

test("只使用指定的讨论分类，不自动回退到其他分类", () => {
  const data = {
    repositoryId: "repo-id",
    categories: [
      { id: "general-id", name: "General" },
      { id: "comments-id", name: "Announcements" },
    ],
  };
  assert.deepEqual(resolveCategory(data, "Announcements"), {
    repoId: "repo-id",
    categoryId: "comments-id",
  });
  assert.throws(() => resolveCategory(data, "Comments"), /unavailable/);
});

test("未安装、关闭讨论或损坏的响应无法启动评论客户端", () => {
  for (const data of [
    null,
    { error: "giscus is not installed on this repository" },
    { repositoryId: "repo-id", categories: [] },
    { repositoryId: "repo-id", categories: [{ name: "Announcements", id: "" }] },
    { repositoryId: "", categories: [{ name: "Announcements", id: "category-id" }] },
  ]) {
    assert.throws(() => resolveCategory(data, "Announcements"));
  }
});
