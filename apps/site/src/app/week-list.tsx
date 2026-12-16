import { Card } from "@cpc/design/parts/card";
import type { WeekSummary } from "@cpc/week/schema/week-types";

const twoDigits = (week: number) => String(week).padStart(2, "0");

export const weekCount = (count: number) => (count === 1 ? "1 week" : `${count} weeks`);

export type SeasonRowLink = { label: string; href: string; note: string };

// WARNING: axe cannot read the contrast of a text glyph, so the arrow is an SVG and not a character.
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
