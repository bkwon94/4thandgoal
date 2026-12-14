/**
 * The War chest waiver page: the budget ring, the bucket tabs, the drift field, the sheet, and the list of the rest of the bucket.
 * It holds the open bucket and the sheet player as state, so it is a client component.
 */
"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@cpc/design/ui/tabs";
import { Toggle } from "@cpc/design/ui/toggle-group";
import { type ComponentType, useEffect, useState } from "react";
import { useMarkHydrated } from "@cpc/design/hooks/use-mark-hydrated";
import { avatarSrc, sleeperHeadshot } from "@cpc/league/images";
import { BarFill } from "@cpc/design/parts/bar-fill";
import { Chapter } from "@cpc/design/parts/chapter";
import { Label } from "@cpc/design/parts/label";
import { Avatar } from "@cpc/league/avatar";
import { Headshot } from "@cpc/league/headshot";
import type { StoreSeasons } from "@cpc/league/stored-season";
import { getTeamPick, setTeamPick } from "./team-pick-store";
import { cn } from "@cpc/design/lib/utils";
import {
  type AvatarMap,
  BEST_ADDS,
  BUCKETS,
  type BucketKey,
  type BudgetRow,
  type TeamNames,
  type TeamPickerProps,
  type WaiverBoard,
  type WaiverPlayer,
} from "./types";
import { DriftField } from "./drift-field";
import { SLOTS } from "./field-layout";
import { holderLine, priceText, teamName, waiverMetaLine } from "./format";
import { PlayerSheet } from "./player-sheet";
import { TeamPick } from "./team-pick";

/* The most money first. Two equal budgets go in waiver order, since the first claim wins a tie bid. */
function byBudget(rows: BudgetRow[]): BudgetRow[] {
  return [...rows].sort((a, b) => b.budget_left - a.budget_left || a.waiver_order - b.waiver_order);
}

/* The viewer's own drop candidates first, so a manager sees his roster before the rest. The sort is stable, so each group keeps the file rank. */
function viewerDropsFirst(players: WaiverPlayer[], viewerId: number | null): WaiverPlayer[] {
  if (viewerId === null) return players;
  const own = (player: WaiverPlayer) => (player.drop?.roster_id === viewerId ? 0 : 1);
  return [...players].sort((a, b) => own(a) - own(b));
}

/* The twelve budgets as a row of avatars over thin bars. The largest budget fills its bar, so the ring needs no league cap.
   The viewer's bar is red, so a manager finds his own budget at once. */
function BudgetRing({
  budgets,
  teams,
  avatars,
  viewerId,
}: {
  budgets: BudgetRow[];
  teams: TeamNames;
  avatars: AvatarMap;
  viewerId: number | null;
}) {
  const rows = byBudget(budgets);
  const top = Math.max(1, ...rows.map((row) => row.budget_left));
  return (
    <ol aria-label="Budgets" className="m-0 grid list-none grid-cols-12 p-0">
      {rows.map((row) => (
        <li key={row.roster_id} className="flex flex-col items-center">
          <Avatar
            src={avatarSrc(avatars, row.roster_id)}
            size="ring"
            className="border-rule-dark bg-card rounded-full border object-cover"
          />
          {/* The bar is a picture of the number under it, so it is hidden from a screen reader. */}
          <span
            aria-hidden
            className="mt-sp-1 h-ring-bar w-ring-bar-w bg-rule-dark relative block overflow-hidden rounded-sm"
          >
            <BarFill
              axis="y"
              pct={(row.budget_left / top) * 100}
              data-viewer={row.roster_id === viewerId || undefined}
              className={cn(
                "absolute inset-x-0 bottom-0 rounded-sm",
                row.roster_id === viewerId ? "bg-accent" : "bg-bar-off",
              )}
            />
          </span>
          <span className="mt-sp-0 text-label text-on-dark-muted tabular-nums">{`$${row.budget_left}`}</span>
          {/* Twelve names do not fit in one row at 390, so the name is for a screen reader only. */}
          <span className="sr-only">{teamName(teams, row.roster_id)}</span>
        </li>
      ))}
    </ol>
  );
}

/* Rank, headshot, player, and price. A drop has no price, so his row names the roster that holds him. */
const ROW_GRID =
  "grid grid-cols-[var(--spacing-standings-rank)_var(--spacing-avatar)_1fr_var(--spacing-val-col)] items-center gap-sp-2 text-row leading-tight tabular-nums";

/* The players after the top six. The field holds the top six, so the list starts at rank 7. */
function RestList({
  players,
  sheetId,
  onOpen,
}: {
  players: WaiverPlayer[];
  sheetId: string | null;
  onOpen: (player: WaiverPlayer) => void;
}) {
  const rest = players.slice(SLOTS.length);
  if (rest.length === 0) return null;
  return (
    <div className="mt-sp-4">
      <Label dark className="mb-sp-1">
        Also
      </Label>
      <ol aria-label="Also" className="m-0 list-none p-0">
        {rest.map((player, index) => {
          const open = player.player_id === sheetId;
          return (
            <li key={player.player_id} className="border-rule-dark border-b">
              {/* The whole row is the button, so the touch target is the row. 44px is the smallest comfortable touch target.
                  A row picks the sheet player, as an orb of the drift field does, so it is the same ui-sdk Toggle as the orb. */}
              <Toggle
                pressed={open}
                onPressedChange={() => onOpen(player)}
                className={cn(
                  ROW_GRID,
                  "press min-h-touch py-sp-1 w-full cursor-pointer border-0 bg-transparent px-0 text-left text-inherit [-webkit-tap-highlight-color:transparent]",
                )}
              >
                <span className={open ? "text-accent-text font-bold" : "text-on-dark-muted"}>
                  {SLOTS.length + index + 1}
                </span>
                {/* The player name sits next to the headshot, so the image is decorative. */}
                {/* The fill is the dark rule, so it stays one step off the black card in both themes. Ink-2 turns light grey in the dark theme. */}
                <Headshot
                  src={sleeperHeadshot(player.player_id)}
                  size="avatar"
                  lazy
                  className="bg-rule-dark rounded-full object-cover object-top"
                />
                <span className="flex min-w-0 flex-col">
                  <b className="font-extrabold">{player.name}</b>
                  <span className="text-meta text-on-dark-muted">
                    {player.drop
                      ? `${waiverMetaLine(player)} · ${holderLine(player.drop)}`
                      : waiverMetaLine(player)}
                  </span>
                </span>
                <span className="text-right font-bold">{priceText(player)}</span>
              </Toggle>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* The War chest page. TeamPicker is the port of the team list: the route passes the picker of the app. The pick keeps
   the season of the page, so a pick of another season asks again. */
export function WarChest({
  board,
  teams,
  avatars,
  seasons,
  TeamPicker,
}: {
  board: WaiverBoard;
  teams: TeamNames;
  avatars: AvatarMap;
  seasons: StoreSeasons;
  TeamPicker: ComponentType<TeamPickerProps>;
}) {
  // Only the buckets in the file get a tab, so an older file shows no empty tabs.
  const tabs = BUCKETS.filter(({ key }) => board.buckets[key]);
  const [bucket, setBucket] = useState<BucketKey>(BEST_ADDS);
  // The sheet holds the player and not an index, so it keeps him when the tab changes to a bucket without him.
  const [sheetPlayer, setSheetPlayer] = useState<WaiverPlayer | null>(
    board.buckets[BEST_ADDS]?.[0] ?? null,
  );
  const sheetId = sheetPlayer?.player_id ?? null;
  // Undefined until the page reads storage after the first render, since the static page has no storage. Null is no pick.
  const [pick, setPick] = useState<number | null | undefined>(undefined);
  // A roster id that the budget table does not hold, such as a stale pick after a league change, counts as no pick.
  const viewer = board.budgets.find((row) => row.roster_id === pick) ?? null;
  const players = viewerDropsFirst(board.buckets[bucket] ?? [], viewer?.roster_id ?? null);
  useMarkHydrated();

  useEffect(() => {
    setPick(getTeamPick(seasons));
  }, [seasons]);

  function choose(rosterId: number) {
    setPick(rosterId);
    setTeamPick(rosterId, seasons.season);
  }

  return (
    <Chapter dark>
      <div className="mb-sp-4">
        {/* Before the read, an empty slot of the chip height holds the place. A returning manager never sees the list flash open,
            and the ring does not move down when his chip shows. */}
        {pick === undefined ? (
          <div aria-hidden className="h-pick-chip" />
        ) : (
          <TeamPick
            viewer={viewer}
            budgets={board.budgets}
            teams={teams}
            avatars={avatars}
            onPick={choose}
            TeamPicker={TeamPicker}
          />
        )}
      </div>
      <Label dark>War chest</Label>
      <BudgetRing
        budgets={board.budgets}
        teams={teams}
        avatars={avatars}
        viewerId={viewer?.roster_id ?? null}
      />
      {/* The bucket chips switch the drift field, so they are tabs: one Tab stop, and the arrow keys between the chips.
          The root adds no box, so the chapter spaces the chips and the field as its own children. */}
      <Tabs
        value={bucket}
        onValueChange={(next) => next !== null && setBucket(next)}
        className="contents"
      >
        <TabsList aria-label="Buckets" className="mt-sp-4 gap-sp-1 flex">
          {tabs.map((tab) => {
            const on = tab.key === bucket;
            return (
              <TabsTab
                key={tab.key}
                value={tab.key}
                className={cn(
                  "press min-h-touch px-sp-2 text-label tracking-caps flex flex-1 cursor-pointer items-center justify-center rounded-full border-0 font-bold whitespace-nowrap uppercase",
                  on ? "bg-accent text-on-dark" : "bg-chip-dark text-on-dark-2",
                )}
              >
                {tab.name}
              </TabsTab>
            );
          })}
        </TabsList>
        {/* One panel takes the value of the open bucket, so the field stays mounted and keeps its measured scale. */}
        <TabsPanel value={bucket} className="mt-sp-3">
          <DriftField bucket={bucket} players={players} openId={sheetId} onOpen={setSheetPlayer} />
        </TabsPanel>
      </Tabs>
      <PlayerSheet
        player={sheetPlayer}
        teams={teams}
        expertsMissing={board.experts_missing === true}
        viewerBudget={viewer?.budget_left ?? null}
      />
      <RestList players={players} sheetId={sheetId} onOpen={setSheetPlayer} />
    </Chapter>
  );
}
