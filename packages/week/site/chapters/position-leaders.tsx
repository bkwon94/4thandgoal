"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@cpc/design/ui/tabs";
import { useState } from "react";
import { num } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { Card } from "@cpc/design/parts/card";
import { PhotoFrame } from "@cpc/design/parts/photo-frame";
import type { HeadshotMap, LeaderBoard, LeaderRow } from "../schema/week-types";
import { photoOf } from "../parts/photo";
import { WeekChapter } from "../parts/week-chapter";
import { stableId, textId } from "@cpc/design/lib/stable-id";

function Row({
  row,
  position,
  headshots,
}: {
  row: LeaderRow;
  position: string;
  headshots: HeadshotMap;
}) {
  return (
    <li
      className="gap-sp-3 py-sp-2 grid list-none grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center"
      {...stableId("leader", position, row.rank)}
    >
      <span className="text-meta text-mute font-mono tabular-nums">{row.rank}</span>
      <PhotoFrame src={photoOf(headshots, row.player_id)} name={row.player} size="md" />
      <span className="min-w-0">
        <span data-player className="text-body block truncate leading-tight font-bold">
          {row.player}
        </span>
        <span className="text-meta text-mute block truncate leading-tight">{row.team}</span>
      </span>
      <span className="text-body font-mono font-bold tabular-nums">{num(row.points)}</span>
    </li>
  );
}

const SENTENCE_END = /(?<=[.!?])(?<!\b(?:Jr|Sr|St)\.)\s+/;

function blurbFor(blurb: string | undefined, board: LeaderBoard | undefined): string | null {
  const leader = board?.rows[0]?.player;
  if (!blurb || !leader) return null;
  const sentences = blurb.split(SENTENCE_END).filter((sentence) => sentence.includes(leader));
  return sentences.length > 0 ? sentences.join(" ") : null;
}

export function PositionLeaders({
  leaders,
  headshots,
  blurb,
}: {
  leaders: LeaderBoard[];
  headshots: HeadshotMap;
  blurb?: string;
}) {
  const [chosen, setChosen] = useState(leaders[0]?.position);
  const board = leaders.find((item) => item.position === chosen) ?? leaders[0];
  const text = blurbFor(blurb, board);
  return (
    <WeekChapter id="leaders" title="Position leaders">
      <Tabs
        value={board?.position ?? null}
        onValueChange={(next) => next !== null && setChosen(next)}
        className="contents"
      >
        <TabsList aria-label="Position" className="gap-sp-2 flex">
          {leaders.map(({ position }) => {
            const on = position === board?.position;
            return (
              <TabsTab
                key={position}
                value={position}
                className={cn(
                  "press min-h-touch min-w-touch rounded-pill text-meta flex-1 cursor-pointer border font-mono font-bold",
                  on ? "border-ink bg-ink text-page" : "border-rule text-ink-2 bg-transparent",
                )}
              >
                {position}
              </TabsTab>
            );
          })}
        </TabsList>
        {board && (
          <TabsPanel value={board.position}>
            <Card className="py-sp-2">
              {board.rows.length > 0 ? (
                <ol aria-label={`${board.position} leaders`} className="m-0 p-0">
                  {board.rows.map((row) => (
                    <Row key={row.rank} row={row} position={board.position} headshots={headshots} />
                  ))}
                </ol>
              ) : (
                <div className="py-sp-2 text-meta text-mute">No starters this week</div>
              )}
            </Card>
          </TabsPanel>
        )}
      </Tabs>
      {text && (
        <p
          className="max-w-measure text-lead leading-body text-ink-2 m-0"
          {...textId("blurb", text)}
        >
          {text}
        </p>
      )}
    </WeekChapter>
  );
}
