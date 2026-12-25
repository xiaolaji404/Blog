import assert from "node:assert/strict";
import test from "node:test";
import { createLearningMap } from "../src/lib/learning-map.ts";

const item = (id, start, status = "in-progress", end = null, parentId = null) => ({
  id,
  start,
  status,
  end,
  parentId,
  title: id,
  summary: id,
  topic: "测试",
});

test("远期计划、当天开始的事项和空地图都能生成有限且可见的坐标", () => {
  for (const items of [
    [],
    [item("new", "2026-12-24")],
    [item("active", "2026-01-01"), item("future", "2030-01-01", "planned")],
  ]) {
    const map = createLearningMap(items, "2026-12-24");
    assert.ok(Number.isFinite(map.todayX));
    for (const branch of map.paths) {
      assert.ok(branch.anchorX > 0 && branch.anchorX < map.width);
      assert.ok(branch.anchorY > 0 && branch.anchorY < map.height);
      assert.ok(!/NaN|Infinity/.test(branch.path));
    }
    if (items.some(({ id }) => id === "future")) {
      assert.ok(map.paths.find(({ id }) => id === "future").anchorX > map.todayX);
    }
  }
});

test("归档子事项连接父分支，保留明确的标题和状态", () => {
  const map = createLearningMap(
    [
      item("parent", "2026-01-01"),
      item("child", "2026-02-01", "completed", "2026-03-01", "parent"),
    ],
    "2026-06-01",
  );
  const child = map.paths.find(({ id }) => id === "child");
  assert.equal(child.parentId, "parent");
  assert.equal(child.closed, true);
  assert.equal(child.title, "child");
  assert.equal(child.active, false);
  assert.ok(child.path.includes("C"));
});

test("手记顺序调整后，子分支仍按父子关系连接", () => {
  const map = createLearningMap(
    [
      item("child", "2026-12-23", "in-progress", null, "parent"),
      item("project", "2026-12-25"),
      item("parent", "2026-12-21"),
    ],
    "2026-12-25",
  );
  const byId = new Map(map.paths.map((branch) => [branch.id, branch]));
  assert.equal(byId.get("child").parentId, "parent");
  assert.deepEqual(
    map.paths.map(({ id }) => id),
    ["parent", "project", "child"],
  );
});
