import { record } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { Card } from "@cpc/design/parts/card";
import type { AvatarMap, TableRow } from "../schema/week-types";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import { managerHrefOrNull } from "@cpc/league/hrefs";
import { WeekChapter } from "../parts/week-chapter";

const PLAYOFF_SPOTS = 6;

const ROW =
  "grid min-h-touch grid-cols-[auto_auto_auto_minmax(0,1fr)_auto_auto] items-center gap-sp-2 py-sp-1 text-inherit no-underline";

function Row({ row, avatars, href }: { row: TableRow; avatars: AvatarMap; href: string | null }) {
  const playoff = row.standing.rank <= PLAYOFF_SPOTS;
  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn("h-sp-5 w-sp-1 rounded-pill", playoff ? "bg-accent" : "bg-raised")}
      />
      <span className="text-meta text-mute font-mono tabular-nums">
        {String(row.standing.rank).padStart(2, "0")}
      </span>
      <Avatar src={avatarSrc(avatars, row.team.roster_id)} />
      {
        // WARNING: The sr-only span is absolute, so without relative it escapes the truncate clip and widens the page.
      }
      <span className="text-body relative truncate leading-tight font-semibold">
        {row.team.name}
        {playoff && <span className="sr-only">, playoff spot</span>}
      </span>
      <span className="text-body text-right font-mono font-bold tabular-nums">
        {record(row.standing.wins, row.standing.losses)}
      </span>
      <span className="text-meta text-mute min-w-[7ch] text-right font-mono tabular-nums">
        {row.standing.points_for.toFixed(2)}
      </span>
    </>
  );
  return href === null ? (
    <div className={ROW}>{content}</div>
  ) : (
    <a href={href} className={cn(ROW, "press")}>
      {content}
    </a>
  );
}

export function Standings({
  table,
  avatars,
  managersHref = null,
  hasMedianGame = true,
}: {
  table: TableRow[];
  avatars: AvatarMap;
  managersHref?: string | null;
  hasMedianGame?: boolean;
}) {
  return (
    <WeekChapter id="standings" title="Standings" note={`Playoff line after ${PLAYOFF_SPOTS}th`}>
      <Card className="py-sp-1">
        <ol aria-label="Standings" className="m-0 list-none p-0">
          {table.map((row) => {
            const cut = row.standing.rank === PLAYOFF_SPOTS;
            return (
              <li
                key={row.team.roster_id}
                data-cut={cut ? "" : undefined}
                className={cn(
                  "border-b last:border-b-0",
                  cut ? "border-accent border-b-2" : "border-rule",
                )}
              >
                <Row
                  row={row}
                  avatars={avatars}
                  href={managerHrefOrNull(managersHref, row.team.roster_id)}
                />
              </li>
            );
          })}
        </ol>
      </Card>
      {hasMedianGame && (
        <div className="text-meta leading-body text-mute">
          Records include the weekly median game: every team plays its opponent and the league
          median each week.
        </div>
      )}
    </WeekChapter>
  );
}
