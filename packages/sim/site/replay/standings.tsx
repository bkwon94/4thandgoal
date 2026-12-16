import { motion } from "framer-motion";
import { oneDecimal, record } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { enter, type Pace, SPRING } from "./pace";
import type { StandingRow } from "./season";
import { stableId } from "@cpc/design/lib/stable-id";

type Marks = { spots: number; byes: number };

const CELL = "font-mono text-meta tabular-nums whitespace-nowrap";

function Move({ move }: { move: number }) {
  if (move === 0) return <span aria-hidden="true" className="w-sp-4" />;
  const up = move > 0;
  return (
    <span className={cn(CELL, "w-sp-4 text-center", up ? "text-move-up" : "text-move-down")}>
      <span aria-hidden="true">{up ? "▲" : "▼"}</span>
      <span className="sr-only">{up ? `up ${move}` : `down ${-move}`}</span>
    </span>
  );
}

export function Standings({
  rows,
  label,
  pace,
  marks,
}: {
  rows: StandingRow[];
  label: string;
  pace: Pace;
  marks?: Marks;
}) {
  const moving = !pace.off && !pace.still;
  return (
    <ol aria-label={label} className="m-0 flex list-none flex-col p-0">
      {rows.map((row) => {
        const bye = marks !== undefined && row.place <= marks.byes;
        const cut = marks !== undefined && row.place === marks.spots;
        const out = marks !== undefined && row.place > marks.spots;
        return (
          <motion.li
            key={row.roster_id}
            layout={moving ? "position" : false}
            transition={SPRING}
            data-roster={row.roster_id}
            {...stableId("sim-row", row.roster_id)}
            data-cut={cut || undefined}
            data-out={out || undefined}
            className={cn(
              "gap-sp-2 border-rule-dark py-sp-1 relative flex items-center border-b transition-colors duration-500",
              out ? "text-on-dark-muted" : "text-on-dark",
            )}
          >
            <span className={cn(CELL, "w-sp-5 text-on-dark-muted")}>
              {String(row.place).padStart(2, "0")}
            </span>
            {marks === undefined && <Move move={row.move} />}
            <span className="text-body min-w-0 flex-1 truncate leading-tight font-semibold">
              {row.name}
            </span>
            {bye && (
              <motion.span
                {...enter(pace, { x: 16 }, { delay: 0.5 })}
                className="rounded-report bg-accent px-sp-2 text-meta tracking-caps font-mono font-bold text-white"
              >
                BYE
              </motion.span>
            )}
            <span className={cn(CELL, "w-sp-6 text-right font-bold")}>
              {record(row.wins, row.losses)}
            </span>
            <span className={cn(CELL, "text-on-dark-2 tablet:inline hidden w-[4.5rem] text-right")}>
              {oneDecimal(row.points)}
            </span>
            {cut && (
              <motion.span
                aria-hidden="true"
                {...enter(pace, { scaleX: 0 }, { duration: 0.6, delay: 0.3 })}
                className="bg-accent absolute inset-x-0 -bottom-px h-0.5 origin-left"
              />
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}
