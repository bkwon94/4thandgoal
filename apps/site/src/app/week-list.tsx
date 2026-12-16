/**
 * The card of the Weekly Reports: one row per week, newest first, then one row per past season. The home page and the
 * season page render it, so the two lists look the same.
 */
import { Card } from "@cpc/design/parts/card";
import type { WeekSummary } from "@cpc/week/schema/week-types";

/* The week number with two digits, as the week chip writes it: "08". */
const twoDigits = (week: number) => String(week).padStart(2, "0");

/* The count of the weeks of a season, such as "13 weeks". */
export const weekCount = (count: number) => (count === 1 ? "1 week" : `${count} weeks`);

/* The season page of a past season, with the count of its weeks, such as "13 weeks". */
export type SeasonRowLink = { label: string; href: string; note: string };

/* The arrow at the end of each row. It is drawn, because axe cannot read the contrast of a glyph. */
function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-mute"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/* One row of the Weekly Reports card: the week number, the dates with the teams of the Matchup of the Week, and an arrow.
   The whole row is the link, so it is 44px tall or more. */
function WeekRow({ week }: { week: WeekSummary }) {
  return (
    <li className="border-rule border-t first:border-t-0">
      <a
        href={week.href}
        className="press group min-h-touch gap-x-sp-3 py-sp-3 text-ink grid grid-cols-[auto_minmax(0,1fr)_auto] items-center no-underline"
      >
        <span aria-hidden="true" className="text-stat font-mono font-bold tabular-nums">
          {twoDigits(week.number)}
        </span>
        <span className="gap-sp-0 flex min-w-0 flex-col">
          <b className="text-lead group-hover:text-accent-ink leading-tight">Week {week.number}</b>
          <span className="text-meta text-mute leading-tight tabular-nums">{week.dates}</span>
          {week.pickTeams && (
            <span className="text-meta text-mute leading-tight">{`${week.pickTeams[0]} vs ${week.pickTeams[1]}`}</span>
          )}
          {week.round && (
            <span className="text-meta text-mute leading-tight">{`Playoffs · ${week.round}`}</span>
          )}
        </span>
        <Arrow />
      </a>
    </li>
  );
}

/* One row of a past season: its name and the count of its weeks. It has no week number, so it has no number column. */
function SeasonRow({ season }: { season: SeasonRowLink }) {
  return (
    <li className="border-rule border-t first:border-t-0">
      <a
        href={season.href}
        className="press group min-h-touch gap-x-sp-3 py-sp-3 text-ink grid grid-cols-[minmax(0,1fr)_auto] items-center no-underline"
      >
        <span className="gap-sp-0 flex min-w-0 flex-col">
          <b className="text-lead group-hover:text-accent-ink leading-tight">{season.label}</b>
          <span className="text-meta text-mute leading-tight tabular-nums">{season.note}</span>
        </span>
        <Arrow />
      </a>
    </li>
  );
}

export function WeekList({
  weeks,
  seasons = [],
}: {
  weeks: WeekSummary[];
  seasons?: SeasonRowLink[];
}) {
  return (
    <Card className="py-0">
      <ul className="m-0 list-none p-0">
        {weeks.map((week) => (
          <WeekRow key={week.href} week={week} />
        ))}
        {seasons.map((season) => (
          <SeasonRow key={season.href} season={season} />
        ))}
      </ul>
    </Card>
  );
}
