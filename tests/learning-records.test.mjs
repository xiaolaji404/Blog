import assert from "node:assert/strict";
import test from "node:test";
import { groupLearningRecords } from "../src/lib/learning-records.ts";

const record = (id, start, status = "in-progress") => ({ id, data: { start, status } });
const ids = (items) => items.map(({ id }) => id);

test("进行中和关注中的记录优先，各组按开始日期从新到旧排列", () => {
  const input = [
    record("done", "2026-12-24", "completed"),
    record("old-active", "2026-11-01"),
    record("recent-active", "2026-12-21"),
    record("watching", "2026-12-20", "watching"),
    record("paused", "2026-12-22", "paused"),
  ];
  const before = ids(input);
  const { items } = groupLearningRecords(input);
  assert.deepEqual(ids(items), ["recent-active", "watching", "old-active", "done", "paused"]);
  assert.deepEqual(ids(input), before);
});

test("只在主列表显示前五条，剩余记录完整保留在折叠组", () => {
  const input = Array.from({ length: 7 }, (_, i) => record(String(i + 1), `2026-12-0${i + 1}`));
  const { latest, older } = groupLearningRecords(input);
  assert.deepEqual(ids(latest), ["7", "6", "5", "4", "3"]);
  assert.deepEqual(ids(older), ["2", "1"]);
  assert.equal(new Set([...latest, ...older].map(({ id }) => id)).size, input.length);
  assert.equal(groupLearningRecords(input.slice(0, 5)).older.length, 0);
  assert.deepEqual(groupLearningRecords([]), { items: [], latest: [], older: [] });
});
