"use client";

import { num, record, shortName } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { OpenCard } from "@cpc/design/parts/open-card";
import type { AvatarMap, Matchup, MatchupSide } from "../schema/week-types";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import { managerHrefOrNull } from "@cpc/league/hrefs";
import { ShareBar, shareOf } from "../parts/share-bar";
import { WeekChapter } from "../parts/week-chapter";
import { gameId } from "./next-week";
import { stableId, textId } from "@cpc/design/lib/stable-id";

function TeamRow({
  side,
  avatars,
  lead,
}: {
  side: MatchupSide;
  avatars: AvatarMap;
  lead: boolean;
}) {
  return (
    <span className="gap-sp-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
      <Avatar src={avatarSrc(avatars, side.team.roster_id)} />
      <span
        className={cn(
          "text-body truncate leading-tight",
          lead ? "text-ink font-bold" : "text-ink-2",
        )}
      >
        {side.team.name}
      </span>
      <span
        className={cn(
          "text-body font-mono tabular-nums",
          lead ? "text-ink font-bold" : "text-mute",
        )}
      >
        {num(side.score)}
      </span>
    </span>
  );
}

function BestChip({ side, avatars }: { side: MatchupSide; avatars: AvatarMap }) {
  if (side.top === null) return null;
  return (
    <>
      <Avatar
        src={avatarSrc(avatars, side.team.roster_id)}
        size={CHIP_AVATAR}
        name={side.team.name}
      />
      {`Best ${shortName(side.top.name)} ${num(side.top.points)}`}
    </>
  );
}

const CHIP_AVATAR = 20;

function chipsOf(matchup: Matchup, avatars: AvatarMap) {
  const [first, second] = matchup.sides;
  const best = [first, second]
    .filter((side) => side.top !== null)
    .map((side) => <BestChip key={side.team.roster_id} side={side} avatars={avatars} />);
  const records = `Records ${record(first.team.wins, first.team.losses)} · ${record(second.team.wins, second.team.losses)}`;
  return [...best, records];
}

function GameCard({
  matchup,
  avatars,
  managersHref,
}: {
  matchup: Matchup;
  avatars: AvatarMap;
  managersHref: string | null;
}) {
  const [first, second] = matchup.sides;
  const href = managerHrefOrNull(managersHref, first.team.roster_id);
  return (
    <li id={gameId("last", first.team.roster_id, second.team.roster_id)} className="list-none">
      <OpenCard
        as="div"
        panelId={`recap-${matchup.id}`}
        panelMarks={stableId("recap", matchup.id)}
        textMarks={matchup.recap === null ? undefined : textId("blurb", matchup.recap)}
        head={
          <>
            <TeamRow side={first} avatars={avatars} lead />
            <ShareBar share={shareOf(first.score, second.score)} tone="page" />
            <TeamRow side={second} avatars={avatars} lead={false} />
          </>
        }
        chips={chipsOf(matchup, avatars)}
        text={matchup.recap}
        action={
          href === null
            ? null
            : { href, label: "Manager page", hiddenLabel: ` of ${first.team.name}` }
        }
      />
    </li>
  );
}

const topScore = (matchup: Matchup) => Math.max(matchup.sides[0].score, matchup.sides[1].score);

export function AllMatchups({
  matchups,
  avatars,
  managersHref = null,
}: {
  matchups: Matchup[];
  avatars: AvatarMap;
  managersHref?: string | null;
}) {
  const games = [...matchups].sort((a, b) => topScore(b) - topScore(a));
  return (
    <WeekChapter id="matchups" title="Every game" note="Tap for the recap">
      <ul className="gap-sp-2 tablet:grid-cols-2 m-0 grid grid-cols-1 p-0">
        {games.map((matchup) => (
          <GameCard
            key={matchup.id}
            matchup={matchup}
            avatars={avatars}
            managersHref={managersHref}
          />
        ))}
      </ul>
    </WeekChapter>
  );
}
