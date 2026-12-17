"use client";

import { Toggle, ToggleGroup } from "@cpc/design/ui/toggle-group";
import { type CSSProperties, Fragment, useState } from "react";
import { Avatar } from "@cpc/league/avatar";
import { useLiveName } from "@cpc/league/live-names";
import { OpenCard } from "@cpc/design/parts/open-card";
import { cn } from "@cpc/design/lib/utils";
import type { ManagerGrade } from "../schema/manager-types";
import { GradeDial } from "./grade-dial";
import { IndexStage } from "./index-stage";
import { RACE_WORDS, type RaceGroup } from "./race-group";

export type IndexRow = {
  id: number;
  place: number;
  name: string;
  avatar: string;
  href: string;
  odds: number | null;
  seed: number | null;
  group: RaceGroup | null;
  facts: string;
  grade: ManagerGrade | null;
};

type Filter = "all" | RaceGroup;

const CHIPS: { filter: Filter; label: string }[] = [
  { filter: "all", label: "All" },
  { filter: "in", label: RACE_WORDS.in },
  { filter: "bubble", label: RACE_WORDS.bubble },
  { filter: "out", label: RACE_WORDS.out },
];

const FINAL_CHIPS = CHIPS.filter(({ filter }) => filter !== "bubble");

function raceText(row: IndexRow): string {
  if (row.seed !== null) return `Seed ${row.seed}`;
  return row.odds === null ? "—" : `${row.odds}%`;
}

function wordsOf(name: string): string[][] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return name.split(" ").map((word) => [...segmenter.segment(word)].map((part) => part.segment));
}

function RollName({ id, name: published }: { id: number; name: string }) {
  const name = useLiveName(id, published);
  let index = 0;
  return (
    <span className="ix-name">
      {wordsOf(name).map((letters, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          <span className="ix-word">
            {letters.map((letter) => {
              const i = index++;
              return (
                <span key={i} className="ix-letter" style={{ "--ix-i": i } as CSSProperties}>
                  <span className="ix-glyph" data-ch={letter}>
                    {letter}
                  </span>
                </span>
              );
            })}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

function RowGrade({ grade, teams }: { grade: ManagerGrade; teams: number }) {
  return (
    <div className="gap-sp-3 flex flex-col">
      <div className="gap-sp-3 flex items-start">
        <span
          aria-label={`Grade ${grade.letter}`}
          className="size-touch rounded-tile border-accent text-stat text-ink flex flex-none items-center justify-center border font-mono leading-none font-bold"
        >
          {grade.letter}
        </span>
        <p className="text-lead leading-body text-ink-2 m-0">{grade.read}</p>
      </div>
      <GradeDial parts={grade.parts} teams={teams} size="small" />
    </div>
  );
}

export function IndexList({
  rows,
  teams,
  final = false,
}: {
  rows: IndexRow[];
  teams: number;
  final?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [stageId, setStageId] = useState<number | null>(null);
  const countOf = (chip: Filter) =>
    chip === "all" ? rows.length : rows.filter((row) => row.group === chip).length;
  const shown = filter === "all" ? rows : rows.filter((row) => row.group === filter);
  const staged = shown.find((row) => row.id === stageId) ?? shown[0];

  const choose = (chip: Filter) => {
    setFilter(chip === filter ? "all" : chip);
    setOpenId(null);
  };

  return (
    // oxlint-disable-next-line design/no-arbitrary-value -- the gap is 5 percent of the width, as in the layout of the item
    <div className="ix desktop:grid desktop:grid-cols-[minmax(0,53fr)_minmax(0,42fr)] desktop:items-start desktop:gap-x-[5%]">
      <div>
        <ToggleGroup<Filter>
          id="race"
          aria-label="Playoff Race"
          value={[filter]}
          onValueChange={(next) => choose(next[0] ?? "all")}
          className="scroll-mt-band-height gap-sp-1 flex flex-wrap"
        >
          {(final ? FINAL_CHIPS : CHIPS).map(({ filter: chip, label }) => {
            const count = countOf(chip);
            const on = chip === filter;
            return (
              <Toggle
                key={chip}
                value={chip}
                disabled={count === 0}
                className={cn(
                  "press min-h-touch rounded-pill px-sp-4 text-body inline-flex cursor-pointer items-center border-0 font-semibold [transition:var(--press),background-color_300ms_ease-out,color_300ms_ease-out] aria-disabled:cursor-default aria-disabled:opacity-60",
                  on ? "bg-ink text-page" : "text-ink-2 bg-transparent",
                )}
              >
                {label}
                <sup className="ml-sp-0 text-meta font-mono leading-none tabular-nums">{count}</sup>
              </Toggle>
            );
          })}
        </ToggleGroup>
        <ul
          key={filter}
          aria-label="Index List"
          className="mt-sp-3 border-rule m-0 list-none border-t p-0"
        >
          {shown.map((row, k) => {
            const open = row.id === openId;
            return (
              <OpenCard
                key={row.id}
                look="row"
                panelId={`index-row-${row.id}`}
                open={open}
                onOpenChange={(next) => setOpenId(next ? row.id : null)}
                onEnter={() => setStageId(row.id)}
                headClassName={cn(
                  "py-sp-1 justify-center border-b [transition:var(--press),border-color_300ms_ease-out]",
                  open ? "border-ink" : "border-rule",
                  row === staged && "desktop:border-ink",
                )}
                head={
                  <span
                    data-staged={row === staged ? "" : undefined}
                    className="ix-cells gap-x-sp-3 grid grid-cols-[1.5rem_auto_minmax(0,1fr)_auto] items-center"
                    style={{ "--ix-k": k } as CSSProperties}
                  >
                    <span className="text-meta text-ink-2 font-mono tabular-nums">{row.place}</span>
                    <Avatar src={row.avatar} />
                    <RollName id={row.id} name={row.name} />
                    <span className="text-body text-ink-2 font-mono tabular-nums">
                      {raceText(row)}
                    </span>
                  </span>
                }
                overview={row.facts}
                action={{ href: row.href, label: "Manager page", hiddenLabel: ` of ${row.name}` }}
              >
                {row.grade && <RowGrade grade={row.grade} teams={teams} />}
              </OpenCard>
            );
          })}
        </ul>
      </div>
      {staged && (
        <div
          data-ix-stage
          // oxlint-disable-next-line design/no-arbitrary-value -- the stage sits one step under the top band, a one-off
          className="desktop:sticky desktop:top-[calc(var(--spacing-band-height)+var(--spacing-sp-4))] desktop:block hidden"
        >
          <IndexStage row={staged} teams={teams} />
        </div>
      )}
    </div>
  );
}
