import {
  sceneScore,
  type HeroScene,
  type SceneGuide,
  type SceneLight,
} from "@cpc/design/parts/scene-math";
import type { ManagerEntry } from "../schema/manager-types";
import { mediansOf } from "./medians";

function resultOf(won: boolean | null): string {
  return won === null ? "—" : won ? "W" : "L";
}

export function managerScene(manager: Pick<ManagerEntry, "weeks">): HeroScene {
  const { weeks } = manager;
  const lights: SceneLight[] = weeks.map((week) => ({
    x: week.week,
    y: week.points,
    label: `Week ${week.week} · ${sceneScore(week.points)} · ${resultOf(week.won)}`,
    tone: week.won ? "bright" : "dim",
  }));

  const medians = weeks.length > 0 ? mediansOf(weeks) : null;
  const guides: SceneGuide[] = medians
    ? [
        {
          label: "WEEK MEDIAN",
          points: weeks.map((week, index) => ({ x: week.week, y: medians[index] })),
        },
      ]
    : [];

  return {
    lights,
    guides,
    margin: null,
    restIndex: lights.length > 0 ? lights.length - 1 : null,
    mode: "settle",
  };
}
