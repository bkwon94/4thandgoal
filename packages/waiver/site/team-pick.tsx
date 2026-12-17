"use client";

import { Button } from "@cpc/design/ui/button";
import { useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import type { AvatarMap, BudgetRow, PickerTeam, TeamNames, TeamPickerProps } from "./types";
import { teamName } from "./format";

const LABEL = "Your team";

function pickerTeams(budgets: BudgetRow[], teams: TeamNames, avatars: AvatarMap): PickerTeam[] {
  return [...budgets]
    .sort((a, b) => a.roster_id - b.roster_id)
    .map((row) => ({
      roster_id: row.roster_id,
      team: teamName(teams, row.roster_id),
      manager: teams[String(row.roster_id)]?.owner ?? "",
      avatar: avatarSrc(avatars, row.roster_id),
      players: [],
    }));
}

function PickChip({
  name,
  avatar,
  budget,
  onChange,
}: {
  name: string;
  avatar: string;
  budget: number;
  onChange: () => void;
}) {
  return (
    <section
      aria-label={LABEL}
      className="h-pick-chip gap-sp-3 rounded-card bg-chip-dark py-sp-1 pl-sp-3 flex items-center"
    >
      <Avatar src={avatar} />
      <span className="flex min-w-0 flex-1 flex-col">
        <b className="text-row truncate leading-tight font-extrabold">{name}</b>
        <span className="text-meta text-on-dark-muted tabular-nums">{`you have $${budget}`}</span>
      </span>
      <Button
        variant="plain"
        type="button"
        onClick={onChange}
        aria-label={`Change ${LABEL.toLowerCase()}`}
        className="press min-h-touch rounded-card px-sp-4 text-label text-on-dark flex-none cursor-pointer border-0 bg-transparent font-bold tracking-wide uppercase underline underline-offset-4"
      >
        Change
      </Button>
    </section>
  );
}

export function TeamPick({
  viewer,
  budgets,
  teams,
  avatars,
  onPick,
  TeamPicker,
}: {
  viewer: BudgetRow | null;
  budgets: BudgetRow[];
  teams: TeamNames;
  avatars: AvatarMap;
  onPick: (rosterId: number) => void;
  TeamPicker: ComponentType<TeamPickerProps>;
}) {
  const [changing, setChanging] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const focusAfterOpen = useRef(false);

  useEffect(() => {
    if (!changing || !focusAfterOpen.current) return;
    focusAfterOpen.current = false;
    list.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
  }, [changing]);

  if (viewer && !changing) {
    return (
      <PickChip
        name={teamName(teams, viewer.roster_id)}
        avatar={avatarSrc(avatars, viewer.roster_id)}
        budget={viewer.budget_left}
        onChange={() => {
          focusAfterOpen.current = true;
          setChanging(true);
        }}
      />
    );
  }
  return (
    <div ref={list}>
      <TeamPicker
        label={LABEL}
        teams={pickerTeams(budgets, teams, avatars)}
        value={viewer?.roster_id ?? null}
        disabledId={null}
        onChange={(rosterId) => {
          setChanging(false);
          onPick(rosterId);
        }}
      />
    </div>
  );
}
