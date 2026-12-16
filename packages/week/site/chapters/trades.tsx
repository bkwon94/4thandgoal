import { Fragment } from "react";
import { cn } from "@cpc/design/lib/utils";
import { Card } from "@cpc/design/parts/card";
import { PhotoFrame } from "@cpc/design/parts/photo-frame";
import type { AvatarMap, Trade, TradeSide } from "../schema/week-types";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import { managerHrefOrNull } from "@cpc/league/hrefs";
import { WeekChapter } from "../parts/week-chapter";

function TeamRow({
  side,
  avatars,
  href,
}: {
  side: TradeSide;
  avatars: AvatarMap;
  href: string | null;
}) {
  const content = (
    <>
      <Avatar src={avatarSrc(avatars, side.team.roster_id)} />
      <span className="min-w-0 truncate">{side.team.name}</span>
    </>
  );
  const row = "flex min-h-touch min-w-0 items-center gap-sp-2 text-body leading-tight font-bold";
  return href === null ? (
    <div className={row}>{content}</div>
  ) : (
    <a href={href} className={cn(row, "press hover-fine:underline text-inherit no-underline")}>
      {content}
    </a>
  );
}

function Side({
  side,
  avatars,
  managersHref,
}: {
  side: TradeSide;
  avatars: AvatarMap;
  managersHref: string | null;
}) {
  return (
    <div className="gap-sp-2 flex min-w-0 flex-col">
      <TeamRow
        side={side}
        avatars={avatars}
        href={managerHrefOrNull(managersHref, side.team.roster_id)}
      />
      <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
        Gets
      </span>
      <ul
        aria-label={`${side.team.name} gets`}
        className="gap-sp-2 m-0 flex list-none flex-col p-0"
      >
        {side.players.map((player) => (
          <li key={player.name} className="gap-sp-2 flex min-w-0 flex-wrap items-center">
            <PhotoFrame src={player.headshot} name={player.name} size="md" decorative />
            <span className="text-body min-w-min grow basis-0 leading-tight font-semibold">
              {player.name}
            </span>
          </li>
        ))}
        {side.picks.map((pick) => (
          <li key={pick} className="text-meta text-mute leading-tight">
            {pick}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Swap() {
  return (
    <div aria-hidden="true" className="text-mute flex justify-center self-center">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 8h14l-3-3M20 16H6l3 3" />
      </svg>
    </div>
  );
}

function TradeCard({
  trade,
  avatars,
  managersHref,
}: {
  trade: Trade;
  avatars: AvatarMap;
  managersHref: string | null;
}) {
  const pair = trade.sides.length === 2;
  return (
    <Card
      as="article"
      className={cn(
        "gap-sp-3 grid items-start",
        pair
          ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
          : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)]",
      )}
    >
      {trade.sides.map((side, index) => (
        <Fragment key={side.team.roster_id}>
          {pair && index === 1 && <Swap />}
          <Side side={side} avatars={avatars} managersHref={managersHref} />
        </Fragment>
      ))}
    </Card>
  );
}

export function Trades({
  trades,
  avatars,
  managersHref = null,
}: {
  trades: Trade[];
  avatars: AvatarMap;
  managersHref?: string | null;
}) {
  if (trades.length === 0) return null;
  return (
    <WeekChapter id="trades" title="Trades" note={`${trades.length} this week`}>
      <div className="gap-sp-2 desktop:grid-cols-2 grid grid-cols-1">
        {trades.map((trade, index) => (
          <TradeCard key={index} trade={trade} avatars={avatars} managersHref={managersHref} />
        ))}
      </div>
    </WeekChapter>
  );
}
