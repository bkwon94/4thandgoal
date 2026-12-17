import { simTileOf } from "@cpc/sim/tile/tile";
import { WeekChapter } from "@cpc/week/parts/week-chapter";
import type { WeekTile } from "@/lib/client-values";
import { loadWeekSim } from "@/lib/data/sim-data";
import { simHref } from "@/lib/routes";
import { YourSimTile } from "./your-sim-tile";

const CHAPTER = { id: "sim", label: "The Race" };

export const weekTile: WeekTile = (season, week) => {
  const sim = loadWeekSim(season, week);
  if (sim === null) return null;
  return {
    chapter: CHAPTER,
    tile: (
      <WeekChapter id={CHAPTER.id} title={CHAPTER.label} note={`After week ${sim.week}`}>
        <div className="rail:min-h-[30vh]">
          <YourSimTile data={simTileOf(sim)} href={simHref(season)} />
        </div>
      </WeekChapter>
    ),
  };
};
