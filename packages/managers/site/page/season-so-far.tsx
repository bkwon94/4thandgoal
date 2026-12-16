import { Chapter } from "@cpc/design/parts/chapter";
import { Label } from "@cpc/design/parts/label";
import { Tile } from "@cpc/design/parts/tile";
import { num } from "@cpc/design/format/format";
import type { Bench, Manager, ManagerGrade, SeasonWeek } from "../schema/manager-types";
import { GradeDial } from "./grade-dial";
import { mediansOf } from "./medians";
import { PointsLine } from "./points-line";

const QUIET_LABEL = "text-meta leading-tight font-semibold tracking-caps text-mute uppercase";

function BenchPoints({ bench }: { bench: Bench | null }) {
  if (bench === null) return <div className="text-meta text-mute m-0">No bench data yet.</div>;
  const { worst } = bench;
  return (
    <div>
      <div className={QUIET_LABEL}>Points Left On The Bench</div>
      <div className="mt-sp-2 text-score text-ink leading-none font-extrabold tabular-nums">
        <span>{num(bench.total)}</span>
        <span className="text-meta text-mute font-semibold">{" points"}</span>
      </div>
      <p className="mt-sp-1 text-lead leading-body text-mute m-0">
        {worst
          ? `Your best lineup would have scored ${num(bench.total)} more points this season. ` +
            `Worst in week ${worst.week}: ${num(worst.points)} points, ${worst.name} sat.`
          : "Your best lineup matched your starters every week."}
      </p>
    </div>
  );
}

function highOf(weeks: SeasonWeek[]): SeasonWeek {
  return weeks.reduce((peak, week) => (week.points > peak.points ? week : peak));
}

function SeasonNumbers({ pointsFor, weeks }: { pointsFor: number; weeks: SeasonWeek[] }) {
  if (weeks.length === 0) return null;
  const high = highOf(weeks);
  const medians = mediansOf(weeks);
  const above = medians ? weeks.filter((week, i) => week.points > medians[i]).length : 0;
  return (
    <div
      role="group"
      aria-label="Season Numbers"
      className="gap-sp-2 tablet:grid-cols-3 grid grid-cols-2"
    >
      <Tile label="Points For" value={num(pointsFor)} />
      {medians && <Tile label="Vs Median" value={`${above}-${weeks.length - above}`} />}
      <Tile label="High Week" value={num(high.points)} note={`week ${high.week}`} />
    </div>
  );
}

function RosterGrade({ grade, teams }: { grade: ManagerGrade; teams: number }) {
  return (
    <div role="group" aria-label="Roster Grade">
      <div className={QUIET_LABEL}>Roster Grade</div>
      <div className="mt-sp-2 gap-sp-3 flex items-baseline">
        <span className="text-score text-ink leading-none font-extrabold">{grade.letter}</span>
        <p className="text-lead leading-body text-mute m-0">{grade.read}</p>
      </div>
      <div className="mt-sp-4">
        <GradeDial parts={grade.parts} teams={teams} />
      </div>
    </div>
  );
}

export function SeasonSoFar({ manager, teams }: { manager: Manager; teams: number }) {
  return (
    <Chapter reveal id="season">
      <Label heading className="text-meta">
        Season So Far
      </Label>
      <PointsLine weeks={manager.weeks} />
      <div className="mt-sp-6">
        <SeasonNumbers pointsFor={manager.points_for} weeks={manager.weeks} />
      </div>
      <div className="mt-sp-6">
        <BenchPoints bench={manager.bench} />
      </div>
      {manager.grade && (
        <div className="mt-sp-6">
          <RosterGrade grade={manager.grade} teams={teams} />
        </div>
      )}
    </Chapter>
  );
}
