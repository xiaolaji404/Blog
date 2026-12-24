import { layoutLearning, type LearningItem } from "./learning-layout.ts";

export const statusLabels: Record<string, string> = {
  planned: "计划中",
  watching: "关注中",
  "in-progress": "探索中",
  paused: "暂停",
  settling: "待整理",
  completed: "已归档",
  frozen: "不再关注",
};

export const noteID = (id: string) => `learning-note-${id}`;

/** Build an ordinary SVG at build time; every branch remains a native link. */
export function createLearningMap(items: LearningItem[], date: string) {
  const { branches, ticks, range } = layoutLearning(items, date);
  const numbers = new Map(
    items.map((item, index) => [item.id, String(index + 1).padStart(2, "0")]),
  );
  const width = 1120;
  const top = Math.max(1.4, ...branches.map((branch) => branch.laneY));
  const bottom = Math.min(-1.4, ...branches.map((branch) => branch.laneY));
  const height = Math.ceil((top - bottom) * 68 + 170);
  const x = (value: number) => 62 + ((value - range.startX) / (range.endX - range.startX)) * 986;
  const y = (value: number) => 76 + (top - value) * 68;
  const axisY = y(0);
  const curves = new Map<string, (position: number) => number>();
  const smooth = (time: number) => time * time * (3 - 2 * time);
  const paths = branches.map((branch) => {
    const startX = x(branch.forkX);
    const endX = x(branch.endX);
    const laneY = y(branch.laneY);
    const parent = branch.parentId ? curves.get(branch.parentId)! : () => axisY;
    const startY = parent(startX);
    const endY = parent(endX);
    const bend = Math.min(48, (endX - startX) / 3);
    const planned = branch.status === "planned";
    const yAt = (position: number) => {
      if (planned) return laneY;
      if (position < startX + bend) {
        return startY + (laneY - startY) * smooth(Math.max(0, (position - startX) / bend));
      }
      if (branch.closed && position > endX - bend) {
        return laneY + (endY - laneY) * smooth(Math.min(1, (position - endX + bend) / bend));
      }
      return laneY;
    };
    curves.set(branch.id, yAt);
    const path = planned
      ? `M ${startX} ${startY} C ${startX - 16} ${startY}, ${startX + 16} ${laneY}, ${startX} ${laneY}`
      : [
          `M ${startX} ${startY}`,
          `C ${startX + bend / 3} ${startY}, ${startX + (bend * 2) / 3} ${laneY}, ${startX + bend} ${laneY}`,
          `L ${branch.closed ? endX - bend : endX} ${laneY}`,
          branch.closed
            ? `C ${endX - (bend * 2) / 3} ${laneY}, ${endX - bend / 3} ${endY}, ${endX} ${endY}`
            : "",
        ].join(" ");
    const anchorX = planned
      ? startX
      : branch.closed
        ? (startX + endX) / 2
        : Math.max(startX + bend, endX - 14);
    return {
      ...branch,
      number: numbers.get(branch.id)!,
      path,
      anchorX,
      anchorY: yAt(anchorX),
      textAnchor: anchorX > 880 ? "end" : anchorX < 170 ? "start" : "middle",
      active: ["in-progress", "watching"].includes(branch.status),
    };
  });
  return {
    width,
    height,
    axisY,
    paths,
    ticks: ticks.filter((tick) => !tick.today).map((tick) => ({ ...tick, x: x(tick.x) })),
    todayX: x(ticks.find((tick) => tick.today)!.x),
  };
}
