/**
 * Position top 10, a chapter of Act I: the ten best players of one position by total league points, with a switch
 * for each position. It opens on RB. It is a client component, because the chosen position is state.
 */
"use client";

import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@cpc/design/ui/tabs";
import { useState } from "react";
import { oneDecimal } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { sleeperHeadshot } from "@cpc/league/images";
import { ReportCard } from "../report/report-card";
import { ReportPhoto } from "../report/report-photo";
import { ReportChapter } from "../report/report-chapter";
import type { PositionBoard, Top10Chapter, TopPlayer } from "../schema/midseason-types";
import { stableId } from "@cpc/design/lib/stable-id";

/* The board that the chapter opens on (decision ticket 10). A league with no RB board opens on its first board. */
export const FIRST_POSITION = "RB";

/* The Sleeper CDN has no headshot for a DEF, whose id is its NFL team, so a DEF frame shows the initials of the team. */
const DEFENSE = "DEF";

/* One row: the rank, a small headshot, the player over his NFL team and the manager who has him, and the points. A player on the wire
   has his tag, such as "Free agent", in the second line in place of a manager, as a fact about him (decision ticket 15). */
function Row({ player }: { player: TopPlayer }) {
  return (
    <li
      className="gap-x-sp-3 border-rule py-sp-2 grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center border-b last:border-b-0"
      {...stableId("top10", player.position, player.rank)}
    >
      <span className="text-meta text-mute font-mono tabular-nums">
        {String(player.rank).padStart(2, "0")}
      </span>
      <ReportPhoto
        src={player.position === DEFENSE ? null : sleeperHeadshot(player.player_id)}
        name={player.name}
        size="sm"
      />
      <span className="min-w-0">
        <span className="text-body block truncate leading-tight font-bold">{player.name}</span>
        <span className="text-meta text-ink-2 block truncate leading-tight">
          {player.nfl_team ?? "No team"}
          {player.manager !== null && ` · ${player.manager}`}
          {player.tag !== null && (
            <>
              {" · "}
              <b className="text-ink font-semibold">{player.tag}</b>
            </>
          )}
        </span>
      </span>
      <span className="text-right">
        <span className="text-body block font-mono font-bold tabular-nums">
          {oneDecimal(player.points)}
        </span>
        <span className="text-meta text-mute block font-mono tabular-nums">
          {oneDecimal(player.points_per_game)} a game
        </span>
      </span>
    </li>
  );
}

export function Top10({ chapter }: { chapter: Top10Chapter }) {
  const boards: PositionBoard[] = chapter.facts.positions;
  const [chosen, setChosen] = useState(
    boards.some((board) => board.position === FIRST_POSITION)
      ? FIRST_POSITION
      : boards[0]?.position,
  );
  const board = boards.find((item) => item.position === chosen) ?? boards[0];
  const chosenIndex = Math.max(
    0,
    boards.findIndex((item) => item.position === board?.position),
  );
  return (
    <ReportChapter
      id={chapter.key}
      title={chapter.title}
      note="Total league points"
      blurb={chapter.blurb}
    >
      {/* The switch picks the board, so it is tabs: one Tab stop, and the arrow keys between the segments. Each segment is a
          44px text tab, and aria-selected tells a screen reader which one is chosen. The 2px accent underline is the indicator
          of the tabs, and it slides under the chosen one on a transform, so the slide stays on the GPU. It is a CSS transition,
          so the reduced-motion rule of globals.css stops it, and the first placement does not slide. The root adds no box, so the chapter spaces the switch and the board as its own children. */}
      <Tabs
        value={board?.position ?? null}
        onValueChange={(next) => next !== null && setChosen(next)}
        className="contents"
      >
        <TabsList aria-label="Position" className="border-rule relative flex border-b">
          {boards.map(({ position }) => {
            const on = position === board?.position;
            return (
              <TabsTab
                key={position}
                value={position}
                className={cn(
                  "press min-h-touch min-w-touch text-meta tracking-caps flex-1 cursor-pointer font-mono font-bold",
                  on ? "text-ink" : "text-mute hover-fine:text-ink-2",
                )}
              >
                {position}
              </TabsTab>
            );
          })}
          <TabsIndicator
            aria-hidden="true"
            data-underline
            className="h-sp-0 bg-accent ease-rise absolute -bottom-px left-0 transition-transform duration-300 data-[activation-direction=none]:transition-none"
            style={{
              // The segments share the row in equal parts, so the line is one segment wide and moves on a transform.
              // A translate percent is of the width of the line. The static page draws it before the tabs measure.
              transform: `translateX(${chosenIndex * 100}%)`,
              width: `${100 / boards.length}%`,
            }}
          />
        </TabsList>
        {/* One panel takes the value of the chosen position and holds its board. */}
        {board !== undefined && (
          <TabsPanel value={board.position}>
            <ReportCard className="py-sp-1">
              <ol aria-label={`${board.position} top 10`} className="m-0 list-none p-0">
                {board.players.map((player) => (
                  <Row key={player.player_id} player={player} />
                ))}
              </ol>
            </ReportCard>
          </TabsPanel>
        )}
      </Tabs>
    </ReportChapter>
  );
}
