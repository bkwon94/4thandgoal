/**
 * The final places of the season, 1 to 12, at the end of the last playoff week. The last two places of a client with
 * fees show the fee that each pays.
 */
import { ordinal } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { Card } from "@cpc/design/parts/card";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import type { AvatarMap, Fees, Place } from "../schema/week-types";
import { WeekChapter } from "../parts/week-chapter";

function placeText(place: number, count: number): string {
  if (place === 1) return "Champion";
  if (place === count) return `${ordinal(place)} · Last place`;
  return ordinal(place);
}

export function FinalPlaces({
  season,
  places,
  avatars,
  fees,
}: {
  season: number;
  places: Place[];
  avatars: AvatarMap;
  fees?: Fees;
}) {
  return (
    <WeekChapter id="places" title="Final places" note={String(season)}>
      <Card className="py-0">
        <ol aria-label="Final places" className="m-0 list-none p-0">
          {places.map(({ place, team, fee }) => (
            <li
              key={team.roster_id}
              className={cn(
                "gap-x-sp-3 py-sp-3 border-rule -mx-sp-4 px-sp-4 grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center border-t first:border-t-0",
                fee !== null && "bg-status-out-tint",
              )}
            >
              <span aria-hidden="true" className="text-meta text-mute font-mono tabular-nums">
                {String(place).padStart(2, "0")}
              </span>
              <Avatar src={avatarSrc(avatars, team.roster_id)} />
              <span className="gap-sp-0 flex min-w-0 flex-col">
                <span
                  className={cn(
                    "text-body leading-tight font-bold break-words",
                    fee !== null ? "text-status-out-ink" : "text-ink",
                  )}
                >
                  {team.name}
                </span>
                <span className="text-meta text-mute leading-tight">
                  {placeText(place, places.length)}
                </span>
              </span>
              {fee !== null && (
                <span className="text-lead text-status-out-ink font-mono font-bold tabular-nums">{`$${fee}`}</span>
              )}
            </li>
          ))}
        </ol>
      </Card>
      {fees !== undefined && (
        <p className="text-lead leading-body text-mute m-0">
          {`The last two places pay: last place $${fees.last_place}, and ${ordinal(places.length - 1)} place $${fees.second_last_place}.`}
        </p>
      )}
    </WeekChapter>
  );
}
