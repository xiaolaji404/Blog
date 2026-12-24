import assert from "node:assert/strict";
import test from "node:test";
import { layoutLearning } from "../src/lib/learning-layout.ts";

const item = (id, start, end = null, parentId = null, status = "in-progress") => ({
  id,
  title: id,
  summary: id,
  topic: "测试",
  status,
  parentId,
  start,
  end,
});

test("日期决定分叉和回归位置，子事项只回到自己的父线", () => {
  const { branches } = layoutLearning(
    [
      item("child", "2026-03-01", "2026-04-01", "parent", "completed"),
      item("parent", "2026-01-01", null),
      item("grandchild", "2026-03-10", "2026-03-20", "child", "completed"),
    ],
    "2026-06-01",
  );
  assert.deepEqual(
    branches.map(({ id }) => id),
    ["parent", "child", "grandchild"],
  );
  const [parent, child, grandchild] = branches;
  assert.equal(child.parentId, parent.id);
  assert.equal(grandchild.parentId, child.id);
  assert.ok(parent.forkX < child.forkX && child.forkX < grandchild.forkX);
  assert.ok(grandchild.endX < child.endX && child.endX < parent.endX);
  assert.ok(Math.abs(grandchild.laneY) > Math.abs(child.laneY));
});

test("进行中事项延伸到今天，计划事项只在开始日期标记", () => {
  const { branches, ticks } = layoutLearning(
    [item("active", "2026-01-01"), item("planned", "2026-03-01", null, null, "planned")],
    "2026-06-01",
  );
  assert.ok(branches[0].endX > branches[1].endX);
  assert.equal(branches[1].endX, branches[1].forkX);
  assert.equal(ticks.at(-1).label, "今天");
});

test("交错的兄弟事项分配到父线两侧，错开的事项复用轨道", () => {
  const { branches } = layoutLearning(
    [
      item("parent", "2026-01-01"),
      item("first", "2026-03-01", "2026-06-01", "parent", "completed"),
      item("second", "2026-04-01", null, "parent"),
      item("third", "2026-07-01", "2026-09-01", "parent", "completed"),
    ],
    "2026-12-01",
  );
  const byId = new Map(branches.map((branch) => [branch.id, branch]));
  const parent = byId.get("parent");
  const first = byId.get("first");
  const second = byId.get("second");
  const third = byId.get("third");
  assert.ok((first.laneY - parent.laneY) * (second.laneY - parent.laneY) < 0);
  assert.equal(first.laneY, third.laneY);
});

test("拒绝子事项超出父事项日期及循环引用", () => {
  assert.throws(() =>
    layoutLearning(
      [item("parent", "2026-01-01", "2026-02-01"), item("child", "2026-01-15", null, "parent")],
      "2026-06-01",
    ),
  );
  assert.throws(() =>
    layoutLearning(
      [item("a", "2026-01-01", null, "b"), item("b", "2026-01-02", null, "a")],
      "2026-06-01",
    ),
  );
});

test("未来计划包含在显示范围内，不受今天的位置截断", () => {
  const { branches, range } = layoutLearning(
    [item("active", "2026-01-01"), item("future", "2030-01-01", null, null, "planned")],
    "2026-12-24",
  );
  assert.ok(range.endX >= branches.find(({ id }) => id === "future").forkX);
});
