/**
 * The picker "Gets": the sheet that adds the players one side gets, with a tab for each other team, a search, and the position chips.
 * A tap on a row toggles a check at once, so each way out of the sheet keeps the picks.
 */
"use client";

import { Button } from "@cpc/design/ui/button";
import { Checkbox, CheckboxGroup } from "@cpc/design/ui/checkbox";
import { Input } from "@cpc/design/ui/input";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@cpc/design/ui/tabs";
import { Toggle, ToggleGroup } from "@cpc/design/ui/toggle-group";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { Headshot } from "@cpc/league/headshot";
import { HEADSHOT_FALLBACK } from "@cpc/league/images";
import type { Team } from "../lib/api";
import type { Get } from "../lib/trade";
import { cn } from "@cpc/design/lib/utils";
import { Sheet } from "./sheet";

/* The chips of the picker. All shows every player, so a kicker still shows under All. */
export const POSITIONS = ["All", "QB", "RB", "WR", "TE", "DEF"] as const;
type Position = (typeof POSITIONS)[number];

/* Another side of the trade that this side can get a player from: its id and its team. */
export type Source = { sideId: number; team: Team };

type PlayerSheetProps = {
  open: boolean;
  // The heading of the side that gets the players, such as "Your Team".
  title: string;
  sources: Source[];
  // The players this side gets now.
  gets: Get[];
  // The player ids that another side already gets, each with the name of that team. A player goes to one team only.
  elsewhere: Map<string, string>;
  onToggle: (get: Get) => void;
  onClose: () => void;
};

/* The pill of a tab or a chip: a touch target, with the brand fill when it is on. */
const PILL =
  "press min-h-touch min-w-touch flex-none cursor-pointer rounded-pill border px-sp-4 text-meta font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const PILL_ON = "border-accent bg-accent text-on-dark";
const PILL_OFF = "border-rule bg-card text-ink hover-fine:bg-raised";

export function PlayerSheet({
  open,
  title,
  sources,
  gets,
  elsewhere,
  onToggle,
  onClose,
}: PlayerSheetProps) {
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<Position>("All");
  // A side can leave while the sheet is closed, so the tab falls back to the first source.
  const source = sources[tab] ?? sources[0];
  const needle = query.trim().toLowerCase();
  const players = (source?.team.players ?? []).filter(
    (p) =>
      (position === "All" || p.position === position) &&
      (needle === "" || p.name.toLowerCase().includes(needle)),
  );
  const checked = (playerId: string) =>
    gets.some((get) => get.playerId === playerId && get.fromSide === source?.sideId);

  return (
    <Sheet
      open={open}
      title={`${title} gets`}
      onClose={onClose}
      footer={
        <Button
          variant="plain"
          type="button"
          onClick={onClose}
          className="press min-h-touch rounded-pill bg-accent px-sp-4 text-lead text-on-dark focus-visible:outline-accent w-full cursor-pointer font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Done{gets.length > 0 ? ` · ${gets.length}` : ""}
        </Button>
      }
    >
      {/* The tabs pick the team whose players the list shows. The root is one column with the gap of the sheet, so each part
          keeps its place. The search and the chips apply to each team, so only the list of the open team sits in its panel. */}
      <Tabs
        value={source ? String(source.sideId) : null}
        onValueChange={(next) => {
          const index = sources.findIndex((s) => String(s.sideId) === next);
          if (index >= 0) setTab(index);
        }}
        className="gap-sp-3 flex flex-col"
      >
        <TabsList aria-label="From team" className="gap-sp-2 flex overflow-x-auto">
          {sources.map((s) => (
            <TabsTab
              key={s.sideId}
              value={String(s.sideId)}
              className={cn(PILL, "max-w-full truncate", s === source ? PILL_ON : PILL_OFF)}
            >
              {s.team.team}
            </TabsTab>
          ))}
        </TabsList>
        <Input
          variant="plain"
          type="search"
          aria-label="Search players"
          placeholder="Search players"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-touch rounded-card border-rule bg-card px-sp-3 text-lead text-ink placeholder:text-mute focus-visible:outline-accent w-full border focus-visible:outline-2"
        />
        {/* The chips filter the list, so they are a toggle group: one Tab stop, and the arrow keys between the chips.
            One chip always stays on, and All shows every player. */}
        <ToggleGroup<Position>
          aria-label="Position"
          value={[position]}
          deselectable={false}
          onValueChange={(next) => next[0] && setPosition(next[0])}
          className="gap-sp-2 flex flex-wrap"
        >
          {POSITIONS.map((p) => (
            <Toggle key={p} value={p} className={cn(PILL, p === position ? PILL_ON : PILL_OFF)}>
              {p}
            </Toggle>
          ))}
        </ToggleGroup>
        {/* One panel takes the value of the open team and holds its list. */}
        {source && (
          <TabsPanel value={String(source.sideId)} className="gap-sp-3 flex flex-col">
            {/* The group holds the checked players of this team. A press reports the whole list, so the toggled player is the
                one id that the list gains or loses. */}
            <CheckboxGroup
              aria-label={source ? `Players of ${source.team.team}` : "Players"}
              value={players.filter((p) => checked(p.player_id)).map((p) => p.player_id)}
              onValueChange={(next, details) => {
                const was = players.filter((p) => checked(p.player_id)).map((p) => p.player_id);
                const toggled = [
                  ...next.filter((id) => !was.includes(id)),
                  ...was.filter((id) => !next.includes(id)),
                ][0];
                if (!source || toggled === undefined) return details.cancel();
                onToggle({ playerId: toggled, fromSide: source.sideId });
              }}
              className="gap-sp-1 flex flex-col"
            >
              {players.map((player) => {
                const on = checked(player.player_id);
                const goesTo = elsewhere.get(player.player_id);
                return (
                  <div key={player.player_id}>
                    <Checkbox
                      value={player.player_id}
                      disabled={goesTo !== undefined}
                      className={cn(
                        "press min-h-touch gap-sp-3 rounded-card px-sp-3 py-sp-1 text-ink focus-visible:outline-accent flex w-full cursor-pointer items-center border text-left focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40",
                        on ? "border-accent bg-card" : "hover-fine:bg-card border-transparent",
                      )}
                    >
                      <Headshot
                        src={player.headshot || HEADSHOT_FALLBACK}
                        size="avatar"
                        lazy
                        className="bg-raised flex-none rounded-full object-cover object-top"
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <b className="text-row truncate leading-tight font-bold">{player.name}</b>
                        <span className="text-meta text-mute">
                          {player.position} {player.nfl_team ?? "FA"}
                          {goesTo !== undefined && ` · to ${goesTo}`}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-sp-6 grid flex-none place-items-center rounded-full border",
                          on ? "border-accent bg-accent text-on-dark" : "border-rule",
                        )}
                      >
                        {on && <CheckIcon className="size-sp-4" />}
                      </span>
                    </Checkbox>
                  </div>
                );
              })}
            </CheckboxGroup>
            {players.length === 0 && <p className="text-lead text-mute m-0">No player matches.</p>}
          </TabsPanel>
        )}
      </Tabs>
    </Sheet>
  );
}
