import { gap } from "@cpc/design/format/format";
import {
  sceneGuideScore,
  sceneScore,
  type HeroScene,
  type SceneLight,
} from "@cpc/design/parts/scene-math";
import type { Matchup, Median, Pick } from "../schema/week-types";

export function matchupScene(week: {
  matchups: Matchup[];
  median: Median | null;
  pick: Pick;
}): HeroScene {
  const [first, second] = week.pick.sides;
  const [winner, loser] = second.winner ? [second, first] : [first, second];
  const pickIds = new Set([winner.team.roster_id, loser.team.roster_id]);

  const sides = week.matchups.flatMap((matchup) => matchup.sides).sort((a, b) => a.score - b.score);
  const lights: SceneLight[] = sides.map((side, index) => ({
    x: index,
    y: side.score,
    label: `${side.team.name} · ${sceneScore(side.score)}`,
    tone: pickIds.has(side.team.roster_id) ? "flare" : "bright",
  }));
  const indexOf = (rosterId: number) => sides.findIndex((side) => side.team.roster_id === rosterId);
  const winnerIndex = indexOf(winner.team.roster_id);

  const median = week.median?.value;
  const guides =
    median === undefined
      ? []
      : [
          {
            label: `MEDIAN ${sceneGuideScore(median)}`,
            points: [
              { x: 0, y: median },
              { x: lights.length - 1, y: median },
            ],
          },
        ];

  return {
    lights,
    guides,
    margin: {
      from: winnerIndex,
      to: indexOf(loser.team.roster_id),
      text: gap(winner.score - loser.score),
    },
    restIndex: winnerIndex,
    mode: "settle",
  };
}
