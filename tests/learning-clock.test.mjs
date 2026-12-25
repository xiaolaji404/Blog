import assert from "node:assert/strict";
import test from "node:test";
import { watchLearningDate } from "../src/lib/learning-clock.ts";
import { createLearningMap } from "../src/lib/learning-map.ts";

const item = (id, start, status = "in-progress", end = null) => ({
  id,
  title: id,
  summary: id,
  topic: "测试",
  parentId: null,
  start,
  status,
  end,
});

test("按北京时间跨年更新，延长进行中分支，保留归档日期和计划节点", (t) => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now: Date.parse("2026-12-31T15:59:30Z") });
  const controller = new AbortController();
  t.after(() => controller.abort());
  const items = [
    item("active", "2026-12-01"),
    item("closed", "2026-12-02", "completed", "2026-12-15"),
    item("planned", "2027-02-01", "planned"),
  ];
  const updates = [];
  watchLearningDate(
    "Asia/Shanghai",
    (date) => updates.push({ date, map: createLearningMap(items, date) }),
    controller.signal,
  );
  assert.equal(updates[0].date, "2026-12-31");
  t.mock.timers.tick(60_000);
  assert.equal(updates.length, 2);
  assert.equal(updates[1].date, "2027-01-01");
  const before = new Map(updates[0].map.paths.map((branch) => [branch.id, branch]));
  const after = new Map(updates[1].map.paths.map((branch) => [branch.id, branch]));
  assert.ok(after.get("active").endX > before.get("active").endX);
  assert.equal(after.get("closed").endX, before.get("closed").endX);
  assert.equal(after.get("planned").endX, before.get("planned").endX);
  assert.equal(after.get("planned").endX, after.get("planned").forkX);
  assert.ok(updates[1].map.todayX > updates[0].map.todayX);
  assert.ok(updates[1].map.ticks.some(({ label }) => label === "2027-01"));
});

test("同一天不重复重画，恢复页面时补齐日期，离开页面后停止更新", (t) => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now: Date.parse("2026-12-25T02:00:00Z") });
  const controller = new AbortController();
  t.after(() => controller.abort());
  const updates = [];
  const refresh = watchLearningDate(
    "Asia/Shanghai",
    (date) => updates.push(date),
    controller.signal,
  );
  t.mock.timers.tick(120_000);
  refresh();
  assert.deepEqual(updates, ["2026-12-25"]);
  t.mock.timers.setTime(Date.parse("2027-01-02T02:00:00Z"));
  refresh();
  assert.deepEqual(updates, ["2026-12-25", "2027-01-02"]);
  controller.abort();
  t.mock.timers.setTime(Date.parse("2027-01-03T02:00:00Z"));
  t.mock.timers.tick(60_000);
  refresh();
  watchLearningDate(
    "Asia/Shanghai",
    () => assert.fail("已取消的页面不应启动更新"),
    controller.signal,
  );
  assert.equal(updates.length, 2);
});
