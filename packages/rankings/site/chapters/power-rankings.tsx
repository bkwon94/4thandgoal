"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@cpc/design/ui/tabs";
import { useEffect, useRef, type ReactNode } from "react";
import { Chapter } from "@cpc/design/parts/chapter";
import { Hero } from "@cpc/design/parts/hero";
import { OpenCard } from "@cpc/design/parts/open-card";
import { BarFill } from "@cpc/design/parts/bar-fill";
import { Reveal } from "@cpc/design/parts/reveal";
import { Rise } from "@cpc/design/parts/rise";
import { Tile } from "@cpc/design/parts/tile";
import { Avatar } from "@cpc/league/avatar";
import { managerHrefOrNull } from "@cpc/league/hrefs";
import { avatarSrc } from "@cpc/league/images";
import { record } from "@cpc/design/format/format";
import { stagger } from "@cpc/design/lib/motion";
import type { Components, Odds, RankingsRow, RankingsWeek } from "../schema/rankings-types";
import { cn } from "@cpc/design/lib/utils";
import { useWeekChoice } from "./week-choice";
import { stableId, stableKey, textId } from "@cpc/design/lib/stable-id";

const COMPONENTS: { key: keyof Components; name: string }[] = [
  { key: "standing", name: "Stand" },
  { key: "form", name: "Form" },
  { key: "schedule_played", name: "Sched" },
  { key: "scoring", name: "Pts" },
];

type AvatarMap = Readonly<Record<string, string>>;

const twoDigits = (rank: number) => String(rank).padStart(2, "0");

// WARNING: axe gives no contrast verdict on a glyph with no letters and the floor fails, so the arrow is a drawn triangle.
export function Movement({ movement }: { movement: number | null }) {
  if (movement === null || movement === 0) {
    return (
      <span>
        <span aria-hidden>–</span>
        <span className="sr-only">{movement === null ? "No last week" : "No change"}</span>
      </span>
    );
  }
  const up = movement > 0;
  return (
    <span className="gap-sp-0 inline-flex items-center">
      <svg
        aria-hidden
        data-arrow={up ? "up" : "down"}
        viewBox="0 0 10 10"
        className={cn(
          "size-[0.7em] fill-current",
          up ? "text-move-up" : "text-move-down rotate-180",
        )}
      >
        <path d="M5 1 9.5 9h-9z" />
      </svg>
      <span className="sr-only">{up ? "Up" : "Down"}</span>
      {Math.abs(movement)}
    </span>
  );
}

function Missing({ what }: { what: string }) {
  return (
    <>
      <span aria-hidden>–</span>
      <span className="sr-only">{what}</span>
    </>
  );
}

function playoffText(odds: Odds | undefined): ReactNode {
  if (!odds) return <Missing what="No odds" />;
  if (odds.status === "in") return "In";
  if (odds.status === "out") return "Out";
  return `${odds.playoff}%`;
}

export function PlayoffOdds({ odds }: { odds: Odds | undefined }) {
  return <>{playoffText(odds)}</>;
}

function playoffFill(odds: Odds): number {
  if (odds.status === "in") return 100;
  if (odds.status === "out") return 0;
  return odds.playoff;
}

export function RecordLine({ row }: { row: RankingsRow }) {
  return (
    <>
      <span>{record(row.wins, row.losses)}</span>
      <span aria-hidden> · </span>
      <Movement movement={row.movement} />
    </>
  );
}

const blurbText = (row: RankingsRow) => row.blurb.map((sentence) => sentence.text).join(" ");

function TopHero({
  row,
  week,
  managersHref,
  final,
}: {
  row: RankingsRow;
  week: RankingsWeek;
  managersHref: string | null;
  final: boolean;
}) {
  const odds = row.odds;
  const href = managerHrefOrNull(managersHref, row.roster_id);
  return (
    <Hero
      label="Rank 1"
      eyebrow={`WEEK ${week.week} // POWER RANKINGS`}
      title={<span {...stableId("rank-hero", row.roster_id)}>{row.name}</span>}
      meta={
        <span className="font-mono tabular-nums">
          <RecordLine row={row} />
        </span>
      }
      stats={
        <Rise step={1} className="tablet:w-auto w-full">
          {final ? (
            <Tile tone="hero" label="Ranking" value="Final" stable="hero-final" />
          ) : (
            <div className="gap-sp-2 grid grid-cols-3">
              <Tile
                tone="hero"
                label="Playoff"
                value={playoffText(odds)}
                stable={stableKey("hero-tile", row.roster_id, "playoff")}
              />
              <Tile
                tone="hero"
                label="Bye"
                value={odds ? `${odds.bye}%` : <Missing what="No odds" />}
                stable={stableKey("hero-tile", row.roster_id, "bye")}
              />
              <Tile
                tone="hero"
                label="Seed"
                value={odds?.seed != null ? String(odds.seed) : <Missing what="No seed" />}
                stable={stableKey("hero-tile", row.roster_id, "seed")}
              />
            </div>
          )}
        </Rise>
      }
      action={
        href === null ? undefined : (
          <Rise step={2}>
            <a
              href={href}
              className="press min-h-touch rounded-pill bg-accent px-sp-6 text-body text-on-dark inline-flex items-center justify-center font-bold no-underline"
            >
              Manager page
            </a>
          </Rise>
        )
      }
    />
  );
}

function chipsOf(row: RankingsRow, final: boolean): ReactNode[] {
  const odds = row.odds;
  const parts = [
    ...COMPONENTS.map(({ key, name }) => (
      <span {...stableId("ladder", row.roster_id, name)}>{`${name} ${row.components[key]}`}</span>
    )),
    <>
      Move <Movement movement={row.movement} />
    </>,
  ];
  if (final) return parts;
  return [
    ...parts,
    odds ? (
      `Bye ${odds.bye}%`
    ) : (
      <>
        Bye <Missing what="No odds" />
      </>
    ),
    odds?.seed != null ? (
      `Seed ${odds.seed}`
    ) : (
      <>
        Seed <Missing what="No seed" />
      </>
    ),
  ];
}

function LadderCard({
  row,
  avatars,
  index,
  managersHref,
  final,
}: {
  row: RankingsRow;
  avatars: AvatarMap;
  index: number;
  managersHref: string | null;
  final: boolean;
}) {
  const href = managerHrefOrNull(managersHref, row.roster_id);
  return (
    <Reveal delay={stagger(index + 1)}>
      <OpenCard
        as="div"
        panelId={`ladder-${row.roster_id}`}
        textMarks={row.blurb.length > 0 ? textId("blurb", blurbText(row)) : undefined}
        headClassName="p-sp-2 pb-0"
        head={
          <>
            <span
              data-rank-panel
              className="rounded-tile bg-raised px-sp-4 py-sp-4 text-hero tracking-grade text-ink block font-mono leading-none font-bold tabular-nums"
            >
              {twoDigits(row.rank)}
            </span>
            <span className="gap-x-sp-3 px-sp-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
              <Avatar src={avatarSrc(avatars, row.roster_id)} />
              <span className="flex min-w-0 flex-col">
                <span className="text-row text-ink truncate leading-tight font-bold">
                  {row.name}
                </span>
                <span
                  className="mt-sp-0 text-meta text-ink-2 font-mono leading-tight tabular-nums"
                  {...stableId("movement", row.roster_id)}
                >
                  <RecordLine row={row} />
                </span>
              </span>
              {!final && (
                <span className="rounded-pill bg-raised px-sp-3 py-sp-1 text-meta text-ink font-mono leading-tight font-bold tabular-nums">
                  Playoff {playoffText(row.odds)}
                </span>
              )}
            </span>
            {row.odds && !final && (
              <span
                aria-hidden
                className="mx-sp-2 h-sp-1 rounded-pill bg-raised block overflow-hidden"
              >
                <BarFill
                  data-odds-bar
                  pct={playoffFill(row.odds)}
                  className="rounded-pill bg-accent block h-full"
                />
              </span>
            )}
          </>
        }
        overview={
          <>
            Rank {row.rank} · <RecordLine row={row} />
          </>
        }
        chips={chipsOf(row, final)}
        text={row.blurb.length > 0 ? blurbText(row) : null}
        action={
          href === null ? null : { href, label: "Manager page", hiddenLabel: ` of ${row.name}` }
        }
      />
    </Reveal>
  );
}

// WARNING: Browsers clip the focus ring at the edge of a scroll box, so the 4px padding and negative margin keep it visible.
function WeekChips({ weeks, chosen }: { weeks: RankingsWeek[]; chosen: number }) {
  const row = useRef<HTMLDivElement>(null);

  // WARNING: The row must stay relative so it is the offsetParent of each chip, or offsetLeft reads from the wrong box.
  useEffect(() => {
    const box = row.current;
    const chip = box?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!box || !chip) return;
    const end = chip.offsetLeft + chip.offsetWidth - box.clientWidth;
    if (end > box.scrollLeft) box.scrollLeft = end;
    else if (chip.offsetLeft < box.scrollLeft) box.scrollLeft = chip.offsetLeft;
  }, [chosen]);

  return (
    <TabsList
      ref={row}
      aria-label="Week"
      className="-m-sp-1 mb-sp-3 gap-sp-1 p-sp-1 relative flex overflow-x-auto"
    >
      {weeks.map(({ week }) => (
        <TabsTab
          key={week}
          value={String(week)}
          aria-label={`Week ${week}`}
          className={cn(
            "press min-h-touch min-w-touch rounded-card px-sp-3 text-row flex-none cursor-pointer border-0 font-extrabold tabular-nums",
            "focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2",
            week === chosen ? "bg-ink text-page" : "bg-card text-ink",
          )}
        >
          {week}
        </TabsTab>
      ))}
    </TabsList>
  );
}

export function PowerRankings({
  weeks,
  avatars,
  managersHref = null,
  finalWeek = null,
}: {
  weeks: RankingsWeek[];
  avatars: AvatarMap;
  managersHref?: string | null;
  finalWeek?: number | null;
}) {
  const { week, choose } = useWeekChoice(weeks);
  const [top, ...rest] = week.rows;
  const final = week.week === finalWeek;
  return (
    <>
      <div className="px-gutter pt-sp-5 tablet:px-0">
        <TopHero key={week.week} row={top} week={week} managersHref={managersHref} final={final} />
        {final && (
          <p className="mt-sp-4 max-w-measure text-lead leading-body text-ink-2 mb-0">
            The ranking ends with the regular season.
          </p>
        )}
        {top.blurb.length > 0 && (
          <p
            className="mt-sp-4 max-w-measure text-lead leading-body text-ink-2 mb-0"
            {...textId("blurb", blurbText(top))}
          >
            {blurbText(top)}
          </p>
        )}
      </div>
      <Tabs
        value={String(week.week)}
        onValueChange={(next) => next !== null && choose(Number(next))}
        className="contents"
      >
        <Chapter>
          <Reveal delay={stagger(0)}>
            <div className="mb-sp-3 gap-sp-3 flex items-baseline justify-between">
              <h2 className="text-meta text-accent-ink m-0 font-mono leading-tight font-bold tracking-wide uppercase">
                The Ladder
              </h2>
              {!final && (
                <span className="text-meta text-mute font-mono leading-tight uppercase">
                  Odds = playoff
                </span>
              )}
            </div>
            <WeekChips weeks={weeks} chosen={week.week} />
          </Reveal>
          <TabsPanel value={String(week.week)}>
            <ol key={week.week} className="gap-sp-2 m-0 flex list-none flex-col p-0">
              {rest.map((row, index) => (
                <li key={row.roster_id}>
                  <LadderCard
                    row={row}
                    avatars={avatars}
                    index={index}
                    managersHref={managersHref}
                    final={final}
                  />
                </li>
              ))}
            </ol>
          </TabsPanel>
        </Chapter>
      </Tabs>
      <Chapter>
        <p className="max-w-measure text-lead leading-body text-ink-2 m-0">
          Each team gets a rank from 1 to 12 in four parts: standing, recent form, schedule played,
          and scoring. Form reads the last 3 weeks: the head-to-head record and streak, the median
          game at half the weight, and the all-play record, and it carries 60 percent of the score.
          Pts ranks scoring: points for and the all-play record.
        </p>
        {!final && (
          <p className="mt-sp-3 text-lead leading-body text-mute mb-0">
            Playoff odds from 5,000 simulated seasons.
          </p>
        )}
      </Chapter>
    </>
  );
}
