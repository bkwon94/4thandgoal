import { Card } from "@cpc/design/parts/card";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import type { RankingsWeek } from "../schema/rankings-types";
import { PlayoffOdds, RecordLine } from "./power-rankings";

type AvatarMap = Readonly<Record<string, string>>;

const twoDigits = (rank: number) => String(rank).padStart(2, "0");

export function TopThree({
  week,
  avatars,
  href,
  final = false,
}: {
  week: RankingsWeek;
  avatars: AvatarMap;
  href: string;
  final?: boolean;
}) {
  return (
    <Card className="py-sp-2">
      <ol aria-label="Top three" className="m-0 list-none p-0">
        {week.rows.slice(0, 3).map((row) => (
          <li
            key={row.roster_id}
            className="gap-x-sp-3 py-sp-2 grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center"
          >
            <span className="text-row font-mono font-bold tabular-nums">{twoDigits(row.rank)}</span>
            <Avatar src={avatarSrc(avatars, row.roster_id)} />
            <span className="flex min-w-0 flex-col">
              <span className="text-row leading-tight font-bold">{row.name}</span>
              <span className="mt-sp-0 text-meta text-ink-2 font-mono leading-tight tabular-nums">
                <RecordLine row={row} />
              </span>
            </span>
            {!final && (
              <span className="text-row font-mono font-bold tabular-nums">
                <span className="sr-only">Playoff odds </span>
                <PlayoffOdds odds={row.odds} />
              </span>
            )}
          </li>
        ))}
      </ol>
      {
        // WARNING: axe gives no contrast verdict on a lone arrow glyph and the floor fails, so the arrow stays an SVG.
      }
      <a
        href={href}
        className="press min-h-touch gap-sp-1 border-rule text-meta tracking-caps text-accent-ink flex items-center border-t font-mono font-bold uppercase no-underline"
      >
        All {week.rows.length} teams
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </a>
    </Card>
  );
}
