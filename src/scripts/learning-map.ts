import { watchLearningDate } from "@/lib/learning-clock";
import { createLearningMap } from "@/lib/learning-map";
import type { LearningItem } from "@/lib/learning-layout";

const SVG_NS = "http://www.w3.org/2000/svg";

export function setupLiveLearningMap(root: HTMLElement, signal: AbortSignal) {
  const source = root.querySelector<HTMLScriptElement>("[data-learning-map-data]");
  const svg = root.querySelector<SVGSVGElement>(".learning-map");
  if (!source?.textContent || !svg) return;
  const { items, timezone } = JSON.parse(source.textContent) as {
    items: LearningItem[];
    timezone: string;
  };
  const branches = new Map(
    Array.from(svg.querySelectorAll<SVGAElement>("[data-learning-id]")).map((branch) => [
      branch.dataset.learningId,
      branch,
    ]),
  );
  const refresh = watchLearningDate(
    timezone,
    (date) => {
      if (date === svg.dataset.mapDate) return;
      const map = createLearningMap(items, date);
      svg.setAttribute("viewBox", `0 0 ${map.width} ${map.height}`);
      svg.setAttribute("width", String(map.width));
      svg.setAttribute("height", String(map.height));
      svg
        .querySelector(".map-trunk")!
        .setAttribute(
          "d",
          `M 32 ${map.axisY + 1} C 310 ${map.axisY - 3}, 790 ${map.axisY + 4}, 1085 ${map.axisY}`,
        );
      svg.querySelector(".map-arrow")!.setAttribute("d", `m 1077 ${map.axisY - 5} 10 5 -10 5`);

      const ticks = document.createDocumentFragment();
      for (const tick of map.ticks) {
        const group = document.createElementNS(SVG_NS, "g");
        group.setAttribute("class", "map-tick");
        const line = document.createElementNS(SVG_NS, "path");
        line.setAttribute("d", `M ${tick.x} 35 L ${tick.x} ${map.height - 54}`);
        const label = document.createElementNS(SVG_NS, "text");
        label.setAttribute("x", String(tick.x));
        label.setAttribute("y", String(map.height - 24));
        label.setAttribute("text-anchor", "middle");
        label.textContent = tick.label.replace("-", ".");
        group.append(line, label);
        ticks.append(group);
      }
      svg.querySelector("[data-learning-ticks]")!.replaceChildren(ticks);

      svg
        .querySelector(".map-today path")!
        .setAttribute("d", `M ${map.todayX} 32 V ${map.height - 53}`);
      const todayLabel = svg.querySelector(".map-today text")!;
      todayLabel.setAttribute("x", String(map.todayX));
      todayLabel.textContent = `记录至 ${date.replaceAll("-", ".")}`;
      for (const branch of map.paths) {
        const link = branches.get(branch.id)!;
        for (const path of link.querySelectorAll("path")) path.setAttribute("d", branch.path);
        for (const circle of link.querySelectorAll("circle")) {
          circle.setAttribute("cx", String(branch.anchorX));
          circle.setAttribute("cy", String(branch.anchorY));
        }
        for (const label of link.querySelectorAll("text")) {
          label.setAttribute("x", String(branch.anchorX));
          label.setAttribute("text-anchor", branch.textAnchor);
          label.setAttribute(
            "y",
            String(branch.anchorY - (label.classList.contains("branch-title") ? 29 : 11)),
          );
        }
      }
      root.querySelector("[data-learning-year]")!.textContent = `${date.slice(0, 4)} / FIELD NOTES`;
      svg.dataset.mapDate = date;
    },
    signal,
  );
  document.addEventListener("visibilitychange", () => !document.hidden && refresh(), { signal });
  window.addEventListener("focus", refresh, { signal });
  window.addEventListener("pageshow", refresh, { signal });
}
