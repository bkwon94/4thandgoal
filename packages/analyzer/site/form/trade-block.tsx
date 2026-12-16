"use client";

import { motion } from "framer-motion";
import { CheckIcon, CircleAlertIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Headshot } from "@cpc/league/headshot";
import { HEADSHOT_FALLBACK } from "@cpc/league/images";
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from "@cpc/design/ui/scroll-area";
import { Toggle, ToggleGroup } from "@cpc/design/ui/toggle-group";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { cn } from "@cpc/design/lib/utils";
import type { TeamPlayer } from "../lib/api";

export const BLOCK_MAX = 3;

const BLOCK_FULL = `Your block holds ${BLOCK_MAX} players. Take one off to add another.`;
const BLOCK_EMPTY = "No one on the block. The search can offer any of your players.";

const POSITIONS = ["QB", "RB", "WR", "TE"];

const SHAKE = [0, -6, 6, -4, 4, 0];

const PIN_SPRING = { type: "spring", duration: 0.4, bounce: 0 } as const;

export function blockRoster(players: TeamPlayer[]): TeamPlayer[] {
  return players
    .filter((player) => POSITIONS.includes(player.position))
    .sort(
      (a, b) =>
        POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position) ||
        a.name.localeCompare(b.name),
    );
}

const SUFFIX = /\s+(?:Jr|Sr)\.?$|\s+(?:II|III|IV|V)\.?$/;

export function lastName(name: string): string {
  const parts = name.replace(SUFFIX, "").split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : parts[0];
}

export function TradeBlock({
  players,
  blockIds,
  onBlockChange,
  disabled,
}: {
  players: TeamPlayer[];
  blockIds: string[];
  onBlockChange: (blockIds: string[]) => void;
  disabled: boolean;
}) {
  const off = useMotionOff();
  const viewport = useRef<HTMLDivElement>(null);
  const [refused, setRefused] = useState(0);
  const roster = blockRoster(players);
  const full = blockIds.length >= BLOCK_MAX;
  const onBlock = blockIds.flatMap((id) => roster.filter((player) => player.player_id === id));
  const order = [...onBlock, ...roster.filter((player) => !blockIds.includes(player.player_id))];
  const pinned = useRef(false);

  // WARNING: Framer Motion measures layout before this layout effect, so the scroll must stay instant here, or each block item jumps backward under the spring.
  useLayoutEffect(() => {
    if (!pinned.current || !viewport.current) return;
    pinned.current = false;
    viewport.current.style.scrollBehavior = "auto";
    viewport.current.scrollLeft = 0;
    viewport.current.style.scrollBehavior = "";
  }, [blockIds]);

  function change(next: string[]) {
    const added = next.find((id) => !blockIds.includes(id));
    if (added === undefined) {
      setRefused(0);
      onBlockChange(blockIds.filter((id) => next.includes(id)));
      return;
    }
    if (full) {
      if (viewport.current) viewport.current.scrollLeft = 0;
      setRefused((count) => count + 1);
      return;
    }
    setRefused(0);
    pinned.current = true;
    onBlockChange([...blockIds, added]);
  }

  return (
    <div className="gap-sp-2 flex flex-col">
      <div className="gap-sp-3 px-sp-1 flex items-baseline justify-between">
        <span className="text-label tracking-caps text-on-dark-muted font-bold uppercase">
          {full ? "Trade block · tap a pick to take it off" : "Trade block · tap to add"}
        </span>
        <span
          className={cn(
            "rounded-pill px-sp-2 py-sp-0 text-meta flex-none font-bold tabular-nums transition-[background-color,color] duration-150 ease-out",
            full ? "bg-chip-dark text-on-dark" : "text-on-dark-muted",
          )}
        >
          {blockIds.length} of {BLOCK_MAX}
        </span>
      </div>
      <ScrollArea className="-mx-hero-x">
        <ScrollAreaViewport
          ref={viewport}
          className="overscroll-x-contain [mask-image:linear-gradient(to_right,transparent,black_var(--spacing-sp-4),black_calc(100%-var(--spacing-sp-6)*2),transparent)] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          <ScrollAreaContent className="w-max">
            <ToggleGroup
              multiple
              aria-label="Trade block"
              value={blockIds}
              onValueChange={change}
              disabled={disabled}
              className="gap-sp-2 px-hero-x py-sp-1 flex"
            >
              {order.map((player) => {
                const on = blockIds.includes(player.player_id);
                return (
                  <motion.div
                    key={player.player_id}
                    layout={off ? false : "position"}
                    transition={PIN_SPRING}
                    className="flex-none"
                  >
                    <Toggle
                      value={player.player_id}
                      aria-label={`${player.name}, ${player.position}`}
                      className="press group/item gap-sp-1 rounded-card py-sp-1 focus-visible:outline-accent flex w-[64px] cursor-pointer flex-col items-center outline-none focus-visible:outline-2 focus-visible:outline-solid aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
                    >
                      <span
                        className={cn(
                          "relative transition-opacity duration-150 ease-out",
                          full && !on && "opacity-40",
                        )}
                      >
                        <Headshot
                          src={player.headshot || HEADSHOT_FALLBACK}
                          size={52}
                          className={cn(
                            "bg-chip-dark ring-offset-band rounded-full object-cover object-top ring-2 ring-offset-2 transition-[box-shadow] duration-150 ease-out",
                            on ? "ring-accent" : "ring-transparent",
                          )}
                        />
                        <span
                          aria-hidden="true"
                          data-check={on}
                          className={cn(
                            "-right-sp-0 -bottom-sp-0 size-sp-5 bg-accent text-on-dark ring-band absolute grid place-items-center rounded-full ring-2 transition-[opacity,scale] duration-150 ease-out",
                            on ? "scale-100 opacity-100" : "scale-50 opacity-0",
                          )}
                        >
                          <CheckIcon className="size-sp-3" strokeWidth={3} />
                        </span>
                      </span>
                      <span
                        className={cn(
                          "text-label w-full truncate text-center leading-tight font-bold transition-[color] duration-150 ease-out",
                          on ? "text-on-dark" : "text-on-dark-2 group-hover/item:text-on-dark",
                        )}
                      >
                        {lastName(player.name)}
                      </span>
                      <span className="text-label text-on-dark-muted leading-none">
                        {player.position}
                      </span>
                    </Toggle>
                  </motion.div>
                );
              })}
            </ToggleGroup>
          </ScrollAreaContent>
        </ScrollAreaViewport>
      </ScrollArea>
      <div aria-live="polite" className="px-sp-1">
        {refused > 0 && full && (
          <motion.p
            key={refused}
            animate={off ? undefined : { x: SHAKE }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="gap-sp-2 text-meta text-on-dark m-0 flex items-start leading-tight font-bold text-pretty"
          >
            <CircleAlertIcon
              aria-hidden="true"
              className="size-sp-4 text-accent-text mt-px flex-none"
            />
            {BLOCK_FULL}
          </motion.p>
        )}
        {blockIds.length === 0 && (
          <p className="text-meta text-on-dark-2 m-0 leading-tight text-pretty">{BLOCK_EMPTY}</p>
        )}
      </div>
    </div>
  );
}
