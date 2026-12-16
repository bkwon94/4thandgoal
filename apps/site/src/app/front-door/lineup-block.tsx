"use client";

import { Button } from "@cpc/design/ui/button";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@cpc/design/ui/segmented-control";
import { useState } from "react";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@cpc/design/ui/collapsible";
import { ChevronDownIcon, LockIcon } from "lucide-react";
import { z } from "zod";

const riskSchema = z.object({
  tag: z.literal("Q"),
  body_part: z.string().nullable(),
  practice: z.string(),
  pivot: z.string(),
});

const swapSchema = z.object({
  over: z.string(),
  over_projection: z.number(),
  reason: z.string().nullable(),
});

const lineupRowSchema = z.object({
  slot: z.string(),
  player: z.string().nullable(),
  player_id: z.string().nullable(),
  position: z.string().nullable(),
  nfl_team: z.string().nullable(),
  opponent: z.string().nullable(),
  kickoff: z.number().nullable(),
  projection: z.number().nullable(),
  locked: z.boolean(),
  risk: riskSchema.nullable(),
  swap: swapSchema.nullable().default(null),
});

export const lineupBlockSchema = z.object({
  kind: z.literal("lineup"),
  topic: z.literal("start_sit"),
  team: z.number(),
  week: z.number(),
  total: z.number(),
  swap_total: z.number().optional(),
  rows: z.array(lineupRowSchema),
  cannot_play: z.array(
    z.object({ name: z.string(), status: z.string(), body_part: z.string().nullable() }),
  ),
});
export type LineupBlock = z.infer<typeof lineupBlockSchema>;
type LineupRow = LineupBlock["rows"][number];
type Absent = LineupBlock["cannot_play"][number];

const STATUS_WORDS: Record<string, string> = {
  Sus: "Suspended",
  NA: "Not active",
  DNR: "Did not report",
};

export function absentText(absent: Absent): string {
  const status = STATUS_WORDS[absent.status] ?? absent.status;
  const part =
    absent.body_part && absent.status !== "Bye" ? ` (${absent.body_part.toLowerCase()})` : "";
  return `${absent.name} ${status}${part}`;
}

const points = (value: number) => value.toFixed(1);

export function kickoffText(ms: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

export const swapsLabel = (count: number) => `With ${count} ${count === 1 ? "Swap" : "Swaps"}`;

export function lineupText(block: LineupBlock): string {
  const rows = block.rows.map(
    (row) =>
      `${row.slot} ${row.player ?? "empty"}${row.projection === null ? "" : ` ${points(row.projection)}`}${row.risk ? " (Q)" : ""}${row.swap ? ` (Swap over ${row.swap.over})` : ""}`,
  );
  const absent =
    block.cannot_play.length > 0
      ? ` Can't play: ${block.cannot_play.map(absentText).join(", ")}.`
      : "";
  const swaps = block.rows.filter((row) => row.swap).length;
  const total =
    swaps > 0
      ? `${points(block.total)} points by projection, ${points(block.swap_total ?? block.total)} ${swapsLabel(swaps).toLowerCase()}`
      : `by projection, ${points(block.total)} points`;
  return `Week ${block.week} lineup ${swaps > 0 ? "with Swaps" : "by projection"}, ${total}: ${rows.join("; ")}.${absent}`;
}

function RowMeta({ row }: { row: LineupRow }) {
  const game = [row.nfl_team, row.opponent && `vs ${row.opponent}`].filter(Boolean).join(" ");
  return (
    <span className="gap-sp-1 text-meta text-mute flex min-w-0 items-center truncate font-mono leading-tight">
      <span className="truncate">{game}</span>
      {row.locked ? (
        <span className="gap-sp-1 inline-flex flex-none items-center">
          <span aria-hidden>·</span>
          <LockIcon aria-hidden className="size-sp-3" strokeWidth={2.5} />
          Locked
        </span>
      ) : (
        row.kickoff !== null && (
          <span className="flex-none">
            <span aria-hidden>· </span>
            {kickoffText(row.kickoff)}
          </span>
        )
      )}
    </span>
  );
}

function SwapLine({ swap }: { swap: NonNullable<LineupRow["swap"]> }) {
  return (
    <span className="text-meta text-ink-2 truncate leading-tight">
      <span className="text-accent-ink font-semibold">Swap</span> over{" "}
      <s className="text-mute decoration-mute">{swap.over}</s>
    </span>
  );
}

function RowLine({ row, open }: { row: LineupRow; open: boolean | null }) {
  return (
    <>
      <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
        {row.slot}
      </span>
      <span className="gap-sp-1 flex min-w-0 flex-col">
        <span className="gap-sp-2 flex min-w-0 items-center">
          <span
            className={`text-row truncate leading-tight font-semibold ${row.player ? "text-ink" : "text-mute"}`}
          >
            {row.player ?? "Empty"}
          </span>
          {row.risk && (
            <span
              aria-label="Questionable"
              className="rounded-letter bg-accent px-sp-1 text-meta text-on-dark flex-none font-mono leading-tight font-bold"
            >
              Q
            </span>
          )}
        </span>
        {row.player && <RowMeta row={row} />}
        {row.swap && <SwapLine swap={row.swap} />}
      </span>
      <span className="gap-sp-1 flex items-center">
        <span
          data-projection={row.projection ?? 0}
          className="text-row text-ink-2 font-mono leading-tight tabular-nums"
        >
          {row.projection === null ? "–" : points(row.projection)}
        </span>
        {open !== null && (
          <ChevronDownIcon
            aria-hidden
            className={`size-sp-4 text-mute transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            strokeWidth={2.25}
          />
        )}
      </span>
    </>
  );
}

const ROW_GRID = "grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-sp-3 py-sp-2";

function Detail({ fact, line }: { fact: string; line: string | null }) {
  return (
    <CollapsiblePanel grow>
      <div
        // oxlint-disable-next-line design/no-arbitrary-value -- the detail lines up under the 3rem rank column plus one step, a one-off
        className="gap-sp-2 pb-sp-3 ml-[calc(3rem+var(--spacing-sp-3))] flex flex-col"
      >
        <p className="text-meta text-mute m-0 font-mono leading-tight">{fact}</p>
        {line && (
          <p
            key={line}
            className="border-accent pl-sp-2 text-body leading-body text-ink m-0 border-l-2 transition-[opacity,filter] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:blur-none starting:opacity-0 starting:blur-[2px]"
          >
            {line}
          </p>
        )}
      </div>
    </CollapsiblePanel>
  );
}

function detailOf(row: LineupRow): { fact: string; line: string | null } | null {
  if (row.swap)
    return {
      fact: `${points(row.projection ?? 0)} against ${points(row.swap.over_projection)} for ${row.swap.over} by projection`,
      line: row.swap.reason,
    };
  if (row.risk)
    return {
      fact: [row.risk.body_part, row.risk.practice].filter(Boolean).join(" · "),
      line: row.risk.pivot,
    };
  return null;
}

function Row({ row, open, onToggle }: { row: LineupRow; open: boolean; onToggle: () => void }) {
  const detail = detailOf(row);
  if (!detail) {
    return (
      <li className={`${ROW_GRID} border-rule border-b last:border-b-0`} data-slot={row.slot}>
        <RowLine row={row} open={null} />
      </li>
    );
  }
  return (
    <li className="border-rule border-b last:border-b-0" data-slot={row.slot}>
      <Collapsible open={open} onOpenChange={onToggle}>
        <CollapsibleTrigger
          className={`${ROW_GRID} press w-full cursor-pointer bg-transparent text-left`}
        >
          <RowLine row={row} open={open} />
        </CollapsibleTrigger>
        <Detail fact={detail.fact} line={detail.line} />
      </Collapsible>
    </li>
  );
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

function DigitColumn({ digit, place }: { digit: number; place: number }) {
  return (
    <span className="relative inline-block h-[1em] overflow-hidden [mask-image:linear-gradient(transparent,black_20%,black_80%,transparent)]">
      <span
        className="flex flex-col transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none"
        style={{ transform: `translateY(${-digit * 10}%)`, transitionDelay: `${place * 40}ms` }}
      >
        {DIGITS.map((d) => (
          <span key={d} className="block h-[1em]">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

function RollingTotal({ value }: { value: number }) {
  const text = points(value);
  const chars = [...text];
  return (
    <span
      data-total={text}
      className="text-row text-ink inline-flex leading-none font-bold tabular-nums"
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex">
        {chars.map((char, index) => {
          const place = chars.length - 1 - index;
          return /\d/.test(char) ? (
            <DigitColumn key={`d${place}`} digit={Number(char)} place={place} />
          ) : (
            <span key={`s${place}`}>{char}</span>
          );
        })}
      </span>
    </span>
  );
}

const SEGMENT =
  "press relative z-1 min-h-touch cursor-pointer rounded-pill bg-transparent px-sp-3 font-mono text-meta leading-tight whitespace-nowrap transition-[color,transform] duration-150 data-checked:font-semibold data-checked:text-ink data-unchecked:text-mute";

function TotalToggle({
  swaps,
  withSwaps,
  onChange,
}: {
  swaps: number;
  withSwaps: boolean;
  onChange: (withSwaps: boolean) => void;
}) {
  return (
    <SegmentedControl
      look="bare"
      aria-label="Total"
      value={withSwaps ? "swaps" : "projection"}
      onValueChange={(next) => next !== null && onChange(next === "swaps")}
      className="rounded-pill bg-raised p-sp-0 relative isolate inline-grid grid-cols-2"
    >
      <SegmentedControlIndicator className="rounded-pill border-door-hair bg-card absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) border transition-[left] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-[activation-direction=none]:transition-none motion-reduce:transition-none" />
      <SegmentedControlItem value="projection" className={SEGMENT}>
        By projection
      </SegmentedControlItem>
      <SegmentedControlItem value="swaps" className={SEGMENT}>
        {swapsLabel(swaps)}
      </SegmentedControlItem>
    </SegmentedControl>
  );
}

export function LineupView({ block }: { block: LineupBlock }) {
  const first = block.rows.findIndex((row) => row.risk !== null || row.swap !== null);
  const swaps = block.rows.filter((row) => row.swap !== null).length;
  const [withSwaps, setWithSwaps] = useState(true);
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(first < 0 ? [] : [first]));
  const toggle = (index: number) =>
    setOpen((now) => {
      const next = new Set(now);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  const label = `Week ${block.week} lineup`;
  return (
    <div className="gap-sp-2 flex min-w-0 flex-col" data-block="lineup">
      {swaps > 0 ? (
        <div role="group" aria-label="Lineup total" className="gap-sp-2 flex flex-col">
          <div className="gap-sp-3 flex items-baseline justify-between">
            <p className="text-meta tracking-caps text-mute m-0 truncate font-mono leading-tight uppercase">
              {label}
            </p>
            <RollingTotal value={withSwaps ? (block.swap_total ?? block.total) : block.total} />
          </div>
          <TotalToggle swaps={swaps} withSwaps={withSwaps} onChange={setWithSwaps} />
        </div>
      ) : (
        <div className="gap-sp-3 flex items-baseline justify-between">
          <p className="text-meta tracking-caps text-mute m-0 truncate font-mono leading-tight uppercase">
            {label}
          </p>
          <p className="text-meta text-mute m-0 flex-none font-mono leading-tight">
            By projection{" "}
            <span className="text-row text-ink font-bold tabular-nums">{points(block.total)}</span>
          </p>
        </div>
      )}
      <ul aria-label={label} className="border-rule m-0 flex list-none flex-col border-t p-0">
        {block.rows.map((row, index) => (
          <Row
            key={`${row.slot}-${index}`}
            row={row}
            open={open.has(index)}
            onToggle={() => toggle(index)}
          />
        ))}
      </ul>
      {block.cannot_play.length > 0 && (
        <p className="text-meta text-ink-2 m-0 leading-tight">
          <span className="text-ink font-semibold">Can&apos;t play:</span>{" "}
          {block.cannot_play.map(absentText).join(", ")}
        </p>
      )}
    </div>
  );
}
