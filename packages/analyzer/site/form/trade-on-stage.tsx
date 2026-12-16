"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { Avatar } from "@cpc/league/avatar";
import { AVATAR_FALLBACK } from "@cpc/league/images";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { EASE_OUT } from "@cpc/design/lib/motion";

export type StageSide = {
  id: number;
  team: string;
  avatar: string | null;
  players: { id: string; name: string; headshot: string }[];
};

const SHOWN = 3;

const TOKEN =
  "relative grid size-stage-token flex-none place-items-center overflow-hidden rounded-full ring-2 ring-band";
const OVERLAP = "-ml-sp-2";

export function initials(name: string): string {
  const parts = name
    .replace(/\s+(Jr|Sr|II|III|IV|V)\.?$/i, "")
    .trim()
    .split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

function riseOf(off: boolean, row: number, index: number) {
  if (off)
    return { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } };
  return {
    initial: { opacity: 0, transform: "translateY(10px) scale(0.92)", filter: "blur(3px)" },
    animate: { opacity: 1, transform: "translateY(0px) scale(1)", filter: "blur(0px)" },
    transition: { duration: 0.4, ease: EASE_OUT, delay: 0.12 + row * 0.07 + index * 0.04 },
  };
}

function Token({
  name,
  src,
  index,
  row,
  rise,
}: {
  name: string;
  src: string;
  index: number;
  row: number;
  rise: boolean;
}) {
  const off = useMotionOff();
  const [failed, setFailed] = useState(src === "");
  return (
    <motion.span
      data-mesh-hole
      title={name}
      style={{ zIndex: SHOWN + 1 - index }}
      className={`${TOKEN} bg-chip-dark ${index > 0 ? OVERLAP : ""}`}
      {...(rise ? riseOf(off, row, index) : {})}
    >
      {failed ? (
        <span className="text-label text-on-dark-2 font-mono font-bold tracking-wide">
          {initials(name)}
        </span>
      ) : (
        <img
          src={src}
          alt=""
          onError={() => setFailed(true)}
          className="size-full max-w-none object-cover object-top"
        />
      )}
    </motion.span>
  );
}

function More({ count, row, rise }: { count: number; row: number; rise: boolean }) {
  const off = useMotionOff();
  return (
    <motion.span
      data-mesh-hole
      className={`${TOKEN} ${OVERLAP} bg-band text-meta text-on-dark outline-rule-dark font-mono font-bold tabular-nums outline-1 -outline-offset-1`}
      {...(rise ? riseOf(off, row, SHOWN) : {})}
    >
      +{count}
    </motion.span>
  );
}

function EmptyToken() {
  return (
    <span
      data-stage-empty
      className="size-stage-token border-rule-dark flex-none rounded-full border border-dashed"
    />
  );
}

function Tokens({ side, row, rise }: { side: StageSide; row: number; rise: boolean }) {
  if (side.players.length === 0) return <EmptyToken />;
  const rest = side.players.length - SHOWN;
  return (
    <span className="flex items-center">
      {side.players.slice(0, SHOWN).map((player, index) => (
        <Token
          key={player.id}
          name={player.name}
          src={player.headshot}
          index={index}
          row={row}
          rise={rise}
        />
      ))}
      {rest > 0 && <More count={rest} row={row} rise={rise} />}
    </span>
  );
}

function Count({ side }: { side: StageSide }) {
  const count = side.players.length;
  if (count === 0) return <EmptyToken />;
  return (
    <span className="text-label text-on-dark-2 font-mono font-bold tracking-wide uppercase tabular-nums">
      {count} {count === 1 ? "player" : "players"}
    </span>
  );
}

export function TradeOnStage({
  sides,
  show,
  rise = false,
}: {
  sides: StageSide[];
  show: "count" | "tokens";
  rise?: boolean;
}) {
  return (
    <ul aria-hidden="true" className="tablet:max-w-stage m-0 flex list-none flex-col p-0">
      {sides.map((side, row) => (
        <li
          key={side.id}
          data-mesh-anchor
          className={`min-h-touch gap-sp-3 py-sp-1 flex items-center ${row > 0 ? "border-rule-dark border-t" : ""}`}
        >
          <Avatar
            src={side.avatar ?? AVATAR_FALLBACK}
            size="ring"
            className="bg-chip-dark flex-none rounded-full object-cover"
          />
          <span
            data-stage-team
            className="text-row tracking-snug text-on-dark min-w-0 flex-1 truncate leading-tight font-extrabold"
          >
            {side.team}
          </span>
          <span className="text-label text-on-dark-2 flex-none font-mono font-bold tracking-wide uppercase">
            gets
          </span>
          <span className="min-w-stage-tokens flex flex-none justify-end">
            {show === "count" ? (
              <Count side={side} />
            ) : (
              <Tokens side={side} row={row} rise={rise} />
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
