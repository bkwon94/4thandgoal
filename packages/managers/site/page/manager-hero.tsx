import { Avatar } from "@cpc/league/avatar";
import { Hero } from "@cpc/design/parts/hero";
import type { HeroScene } from "@cpc/design/parts/scene-math";
import { Rise } from "@cpc/design/parts/rise";
import { Tile } from "@cpc/design/parts/tile";
import { ordinal, record } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import type { Manager, SeasonWeek } from "../schema/manager-types";
import { GradeMark, GradePopover } from "./grade-popover";
import { OddsCount } from "./odds-count";
import type { FinalSeed } from "./race-group";
import { stableId } from "@cpc/design/lib/stable-id";

function changeWords(change: number): string {
  if (change === 0) return "no change";
  return change > 0 ? `up ${change}` : `down ${Math.abs(change)}`;
}

const HERO_CAPS =
  "w-fit font-mono text-meta leading-tight font-bold tracking-wide text-accent-text uppercase";

function WeekChip({ week }: { week: SeasonWeek }) {
  const letter = week.won === null ? "—" : week.won ? "W" : "L";
  return (
    <li className="gap-sp-1 flex flex-col items-center">
      <span
        data-result={week.won === null ? "none" : week.won ? "win" : "loss"}
        {...stableId("result", week.week)}
        className={cn(
          "size-avatar text-meta text-on-dark flex items-center justify-center rounded-sm font-mono leading-none font-bold",
          week.won ? "bg-accent" : "border-rule-dark bg-chip-dark border",
        )}
      >
        {letter}
      </span>
      <span className="text-meta text-on-dark-2 font-mono leading-none tabular-nums">
        {week.week}
      </span>
    </li>
  );
}

export function ManagerHero({
  manager,
  avatar,
  teams,
  through,
  scene,
  finalSeed,
}: {
  manager: Manager;
  avatar: string;
  teams: number;
  through: number;
  scene?: HeroScene;
  finalSeed?: FinalSeed;
}) {
  const { grade } = manager;
  return (
    <Hero
      label={manager.team.name}
      scene={scene}
      eyebrow={`${record(manager.wins, manager.losses)} · ${ordinal(manager.standing)} of ${teams}`}
      title={manager.team.name}
      meta={manager.team.owner}
      feature={
        <Rise step={1} className="gap-sp-5 flex flex-col">
          <div className="gap-x-sp-5 gap-y-sp-4 flex flex-wrap items-center">
            <Avatar src={avatar} size="headshot" />
            <div className="min-w-0 flex-1">
              <div className={cn(HERO_CAPS, "flex items-center")}>
                Grade
                {grade && <GradeMark />}
                {grade && (
                  <span className="ml-sp-3 text-on-dark-2 font-normal tracking-normal normal-case">
                    after week {through}
                  </span>
                )}
              </div>
              <div className="mt-sp-2 gap-x-sp-5 gap-y-sp-2 flex flex-wrap items-center">
                <div className="text-hero font-mono leading-none font-bold">
                  {grade ? (
                    <GradePopover grade={grade} teams={teams} />
                  ) : (
                    <span aria-label="No grade">—</span>
                  )}
                </div>
                {grade && (
                  <div className="max-w-measure text-lead leading-body text-on-dark-2 min-w-0 flex-1">
                    {grade.read}
                  </div>
                )}
              </div>
            </div>
          </div>
          {manager.weeks.length > 0 && (
            <ol aria-label="Results By Week" className="gap-sp-2 m-0 flex list-none flex-wrap p-0">
              {manager.weeks.map((week) => (
                <WeekChip key={week.week} week={week} />
              ))}
            </ol>
          )}
        </Rise>
      }
      stats={
        <Rise step={2} className="tablet:w-auto w-full">
          <div role="group" aria-label="Hero Numbers" className="gap-sp-2 grid grid-cols-3">
            {finalSeed ? (
              <Tile
                tone="hero"
                label="Final seed"
                value={ordinal(finalSeed.seed)}
                stable="final-seed"
              />
            ) : (
              <OddsTiles manager={manager} />
            )}
          </div>
        </Rise>
      }
    />
  );
}

function OddsTiles({ manager }: { manager: Manager }) {
  const { odds } = manager;
  return (
    <>
      <Tile
        tone="hero"
        label="Playoff"
        value={odds ? <OddsCount value={odds.playoff} /> : "—"}
        note={odds && manager.odds_change !== null ? changeWords(manager.odds_change) : undefined}
        stable="odds-playoff"
      />
      <Tile tone="hero" label="Bye" value={odds ? `${odds.bye}%` : "—"} stable="odds-bye" />
      <Tile
        tone="hero"
        label="Seed"
        value={odds && odds.seed !== null ? ordinal(odds.seed) : "—"}
        stable="odds-seed"
      />
    </>
  );
}
