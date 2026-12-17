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

function byBudget(rows: BudgetRow[]): BudgetRow[] {
  return [...rows].sort((a, b) => b.budget_left - a.budget_left || a.waiver_order - b.waiver_order);
}

function viewerDropsFirst(players: WaiverPlayer[], viewerId: number | null): WaiverPlayer[] {
  if (viewerId === null) return players;
  const own = (player: WaiverPlayer) => (player.drop?.roster_id === viewerId ? 0 : 1);
  return [...players].sort((a, b) => own(a) - own(b));
}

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
          <span className="sr-only">{teamName(teams, row.roster_id)}</span>
        </li>
      ))}
    </ol>
  );
}

const ROW_GRID =
  "grid grid-cols-[var(--spacing-standings-rank)_var(--spacing-avatar)_1fr_var(--spacing-val-col)] items-center gap-sp-2 text-row leading-tight tabular-nums";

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
  const tabs = BUCKETS.filter(({ key }) => board.buckets[key]);
  const [bucket, setBucket] = useState<BucketKey>(BEST_ADDS);
  const [sheetPlayer, setSheetPlayer] = useState<WaiverPlayer | null>(
    board.buckets[BEST_ADDS]?.[0] ?? null,
  );
  const sheetId = sheetPlayer?.player_id ?? null;
  const [pick, setPick] = useState<number | null | undefined>(undefined);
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
