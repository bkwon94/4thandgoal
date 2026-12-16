"use client";

import { useId } from "react";
import { z } from "zod";
import { LedgerLabel, LedgerRow } from "./ledger-row";

const BENCH = "Bench";

export const waiverListSchema = z.object({
  kind: z.literal("waiver_list"),
  fact: z.string(),
  rows: z.array(
    z.object({
      name: z.string(),
      position: z.string(),
      nfl_team: z.string().nullable(),
      projection: z.number(),
      slot: z.string(),
      kind: z.enum(["add", "stash"]),
      why: z.array(z.string()),
    }),
  ),
  empty: z.string().nullable(),
});
export type WaiverList = z.infer<typeof waiverListSchema>;
type WaiverRow = WaiverList["rows"][number];

const slotWord = (slot: string) => (slot === BENCH ? BENCH : `${slot} slot`);
const points = (projection: number) => projection.toFixed(1);

export function waiverListText(block: WaiverList): string {
  if (block.rows.length === 0) return block.empty ?? block.fact;
  const rows = block.rows.map((row) =>
    [
      row.name,
      row.position,
      row.nfl_team,
      `${points(row.projection)} projected`,
      slotWord(row.slot),
    ]
      .filter(Boolean)
      .join(", "),
  );
  return `${block.fact}: ${rows.join("; ")}.`;
}

function WaiverHead({ row }: { row: WaiverRow }) {
  return (
    <span className="gap-x-sp-3 grid grid-cols-[minmax(0,1fr)_auto] items-center">
      <span className="gap-sp-0 flex min-w-0 flex-col">
        <span className="text-row text-ink truncate leading-tight font-semibold">{row.name}</span>
        <span className="text-meta text-mute truncate font-mono leading-tight">
          {[row.position, row.nfl_team].filter(Boolean).join(" · ")}
          {" · "}
          <span className={row.kind === "add" ? "text-accent-ink" : "text-mute"}>
            {slotWord(row.slot)}
          </span>
        </span>
      </span>
      <span className="gap-sp-0 flex flex-col items-end">
        <span className="text-row text-ink-2 font-mono leading-tight tabular-nums">
          {points(row.projection)}
        </span>
        <span className="text-meta text-mute font-mono leading-tight">proj</span>
      </span>
    </span>
  );
}

function Why({ why }: { why: string[] }) {
  const [lead, ...rest] = why;
  return (
    <div className="gap-sp-2 flex flex-col">
      {lead && <p className="text-body text-ink m-0 leading-tight font-semibold">{lead}</p>}
      {rest.length > 0 && (
        <ul className="gap-sp-1 pl-sp-4 text-body leading-body text-ink-2 marker:text-mute m-0 flex list-disc flex-col">
          {rest.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function WaiverListView({ block, live }: { block: WaiverList; live: boolean }) {
  const id = useId();
  return (
    <div className="gap-sp-2 flex min-w-0 flex-col" data-block="waiver_list">
      <LedgerLabel id={id}>{block.fact}</LedgerLabel>
      {block.rows.length > 0 ? (
        <ul aria-labelledby={id} className="border-rule m-0 flex list-none flex-col border-t p-0">
          {block.rows.map((row, index) => (
            <LedgerRow
              key={row.name}
              panelId={`${id}-row-${index}`}
              label={row.name}
              live={live}
              index={index}
              head={<WaiverHead row={row} />}
            >
              <Why why={row.why} />
            </LedgerRow>
          ))}
        </ul>
      ) : (
        block.empty && <p className="text-body leading-body text-ink-2 m-0">{block.empty}</p>
      )}
    </div>
  );
}
