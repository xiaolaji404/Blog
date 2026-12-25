export type LearningItem = {
  id: string;
  title: string;
  summary: string;
  status: string;
  topic: string;
  parentId: string | null;
  start: string;
  end: string | null;
};

export type BranchData = LearningItem & {
  forkX: number;
  endX: number;
  laneY: number;
  side: number;
  closed: boolean;
};

const DAY = 86_400_000;
const GAP = 0.82;

function dayNumber(value: string) {
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    throw new Error(`无效的学习日期：${value}`);
  }
  return timestamp / DAY;
}

export function todayInTimezone(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (name: string) => parts.find((item) => item.type === name)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function layoutLearning(items: LearningItem[], today: string) {
  const currentDay = dayNumber(today);
  const byId = new Map(items.map((item) => [item.id, item]));
  if (byId.size !== items.length) throw new Error("学习节点 ID 重复");
  const children = new Map<string, LearningItem[]>();
  const depth = new Map<string, number>();
  const getDepth = (id: string, visiting = new Set<string>()): number => {
    if (depth.has(id)) return depth.get(id)!;
    const item = byId.get(id);
    if (!item || visiting.has(id)) throw new Error(`学习节点引用不存在或形成循环：${id}`);
    visiting.add(id);
    const level = item.parentId ? getDepth(item.parentId, visiting) + 1 : 0;
    visiting.delete(id);
    depth.set(id, level);
    return level;
  };
  for (const item of items) {
    const start = dayNumber(item.start);
    const end = item.end ? dayNumber(item.end) : null;
    if (end !== null && end <= start) throw new Error(`结束日期必须晚于开始日期：${item.id}`);
    if (["settling", "completed", "frozen"].includes(item.status) && end === null) {
      throw new Error(`已结束的学习事项需要填写结束日期：${item.id}`);
    }
    if (end !== null && end > currentDay && item.status !== "planned") {
      throw new Error(`结束日期不能晚于今天：${item.id}`);
    }
    if (item.parentId) {
      const parent = byId.get(item.parentId);
      if (!parent) throw new Error(`学习节点引用不存在：${item.id}`);
      if (parent.status === "planned")
        throw new Error(`计划事项尚未形成可分叉的时间线：${item.id}`);
      if (start <= dayNumber(parent.start))
        throw new Error(`子事项必须在父事项开始后分叉：${item.id}`);
      if (parent.end && (end ?? currentDay) > dayNumber(parent.end)) {
        throw new Error(`子事项不能晚于父事项结束：${item.id}`);
      }
      const siblings = children.get(item.parentId) || [];
      siblings.push(item);
      children.set(item.parentId, siblings);
    }
    getDepth(item.id);
  }
  const byStart = (a: LearningItem, b: LearningItem) =>
    a.start.localeCompare(b.start) || a.id.localeCompare(b.id);
  for (const siblings of children.values()) siblings.sort(byStart);
  const roots = items.filter((item) => !item.parentId).sort(byStart);
  const subtreeWidth = new Map<string, number>();
  const widthOf = (id: string): number => {
    if (subtreeWidth.has(id)) return subtreeWidth.get(id)!;
    const width = 1 + (children.get(id) || []).reduce((sum, child) => sum + widthOf(child.id), 0);
    subtreeWidth.set(id, width);
    return width;
  };
  roots.forEach((root) => widthOf(root.id));

  const lane = new Map<string, { y: number; side: number }>();
  const finishOf = (item: LearningItem) =>
    item.status === "planned"
      ? dayNumber(item.start) + 1
      : item.end
        ? dayNumber(item.end)
        : Math.max(dayNumber(item.start) + 1, currentDay);
  const overlap = (a: LearningItem, b: LearningItem) =>
    dayNumber(a.start) < finishOf(b) && dayNumber(b.start) < finishOf(a);
  const interleaved = (a: LearningItem, b: LearningItem) => {
    const aStart = dayNumber(a.start);
    const bStart = dayNumber(b.start);
    const aEnd = finishOf(a);
    const bEnd = finishOf(b);
    return (
      (aStart < bStart && bStart < aEnd && aEnd < bEnd) ||
      (bStart < aStart && aStart < bEnd && bEnd < aEnd)
    );
  };
  const placeChildren = (id: string) => {
    const parent = lane.get(id)!;
    const siblings = children.get(id) || [];
    const directions = new Map<string, number>();
    for (const child of siblings) {
      const crossings = (direction: number) =>
        siblings.filter(
          (other) => directions.get(other.id) === direction && interleaved(child, other),
        ).length;
      directions.set(child.id, crossings(1) <= crossings(-1) ? 1 : -1);
    }
    for (const child of siblings) {
      const direction = directions.get(child.id)!;
      const peers = siblings.filter((other) => directions.get(other.id) === direction);
      // A containing interval sits farther from its parent; disjoint intervals reuse a lane.
      const rank =
        1 +
        peers
          .filter(
            (other) =>
              other.id !== child.id &&
              overlap(child, other) &&
              (finishOf(other) < finishOf(child) ||
                (finishOf(other) === finishOf(child) && other.id < child.id)),
          )
          .reduce((sum, other) => sum + widthOf(other.id), 0);
      const side = parent.side * direction;
      lane.set(child.id, { y: parent.y + side * rank * GAP, side });
      placeChildren(child.id);
    }
  };
  for (const side of [1, -1]) {
    let offset = 1.5;
    const sideRoots = roots.filter((_, index) => (index % 2 === 0 ? 1 : -1) === side);
    for (const root of [...sideRoots].reverse()) {
      lane.set(root.id, { y: side * offset, side });
      placeChildren(root.id);
      offset += widthOf(root.id) * GAP + 0.5;
    }
  }

  const firstDay = Math.min(currentDay, ...items.map((item) => dayNumber(item.start)));
  const lastDay = Math.max(
    currentDay,
    ...items.map((item) => (item.status === "planned" ? dayNumber(item.start) : finishOf(item))),
  );
  const scale = 24 / Math.max(120, lastDay - firstDay);
  const x = (day: number) => -10 + (day - firstDay) * scale;
  const branches: BranchData[] = [...items]
    .sort((a, b) => getDepth(a.id) - getDepth(b.id) || byStart(a, b))
    .map((item) => {
      const closed = Boolean(item.end);
      const start = dayNumber(item.start);
      const finish = item.end
        ? dayNumber(item.end)
        : item.status === "planned"
          ? start
          : Math.max(start + 1, currentDay);
      const position = lane.get(item.id)!;
      return {
        ...item,
        forkX: x(start),
        endX: x(finish),
        laneY: position.y,
        side: position.side,
        closed,
      };
    });
  const maxY = Math.max(2.8, ...branches.map((branch) => Math.abs(branch.laneY) + 0.7));
  const ticks: { x: number; label: string; today?: boolean }[] = [];
  const month = new Date(firstDay * DAY);
  month.setUTCDate(1);
  month.setUTCMonth(Math.ceil(month.getUTCMonth() / 3) * 3);
  while (month.getTime() / DAY <= lastDay) {
    const day = month.getTime() / DAY;
    if (day >= firstDay) {
      ticks.push({
        x: x(day),
        label: `${month.getUTCFullYear()}-${String(month.getUTCMonth() + 1).padStart(2, "0")}`,
      });
    }
    month.setUTCMonth(month.getUTCMonth() + 3);
  }
  ticks.push({ x: x(currentDay), label: "今天", today: true });
  return {
    branches,
    ticks,
    range: { startX: x(firstDay) - 1.5, endX: x(lastDay), maxY },
  };
}
