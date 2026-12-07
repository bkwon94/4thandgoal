/**
 * The sheet that asks for Your team. It lists the teams of the league by name. On the first visit it has no skip, no close,
 * and no login, because every Suggestion of the front door comes from Your team (decision 08). On a change of team it closes and keeps the old team.
 */
"use client";

import { motion } from "framer-motion";
import { XIcon } from "lucide-react";
import { useRef, useState } from "react";
import {
  Sheet,
  SheetBackdrop,
  SheetClose,
  SheetContent,
  SheetGrip,
  SheetTitle,
} from "@cpc/design/ui/sheet";
import { Radio, RadioGroup, RadioIndicator } from "@cpc/design/ui/radio";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import type { DoorTeam } from "@/lib/data/front-door-data";
import { fadeIn, staggerOf } from "./motion";

/* The check lands, then the sheet leaves, so the tap reads as done before the page changes. */
const PICK_BEAT_MS = 420;

/* 1st, 2nd, 3rd, 11th, 12th: the place of a team in the standings. */
function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th"}`;
}

/* onClose comes only on a change of team. Without it, the sheet of the first visit is not dismissible: a drag, Escape, and a
   tap on the dim do nothing, and it has no close button. The Drawer owns the slide, the drag, the dim, the focus trap, and
   the fade under reduced motion. */
export function TeamSheet({
  siteName,
  teams,
  current,
  onPick,
  onClose,
}: {
  siteName: string;
  teams: DoorTeam[];
  current: number | null;
  onPick: (id: number) => void;
  onClose?: () => void;
}) {
  const off = useMotionOff();
  const [chosen, setChosen] = useState<number | null>(current);
  const [open, setOpen] = useState(true);
  // The team that a tap picked. The sheet leaves first, then onPick runs, so the page changes after the sheet is gone.
  const picked = useRef<number | null>(null);

  const choose = (id: number) => {
    if (chosen !== null && chosen !== current) return;
    setChosen(id);
    picked.current = id;
    window.setTimeout(() => setOpen(false), PICK_BEAT_MS);
  };

  // The sheet is gone, so the parent drops it. A pick keeps the new team, and a close keeps the old team.
  const left = (isOpen: boolean) => {
    if (isOpen) return;
    if (picked.current !== null) onPick(picked.current);
    else onClose?.();
  };

  return (
    <Sheet
      side="bottom"
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={left}
      dismissible={onClose !== undefined}
      container={typeof document === "undefined" ? undefined : document.body}
    >
      <SheetBackdrop />
      <SheetContent
        aria-describedby="your-team-line"
        className="max-w-sheet rounded-t-hero border-rule bg-card shadow-sheet tablet:max-h-[80dvh] mx-auto flex max-h-[88dvh] w-full flex-col border border-b-0"
      >
        {/* The grip says "sheet" to a thumb. On a change of team the sheet drags down to close. On the first visit it has no
            close, so a drag springs back. */}
        <SheetGrip className="mt-sp-2 w-sp-6 h-sp-1" />
        {/* With a close, the right pad of the header clears the X, so a long title never runs under it. */}
        <div
          // oxlint-disable-next-line design/no-arbitrary-value -- the pad clears the 44 px close button plus one step, a one-off
          className={`gap-sp-1 px-sp-5 pt-sp-4 pb-sp-3 relative flex flex-none flex-col ${onClose ? "pr-[calc(var(--spacing-touch)+var(--spacing-sp-2))]" : ""}`}
        >
          {onClose && (
            <SheetClose
              aria-label="Close"
              className="press top-sp-2 right-sp-2 size-touch rounded-pill text-mute hover-fine:text-ink absolute flex items-center justify-center"
            >
              <XIcon aria-hidden className="size-sp-5" />
            </SheetClose>
          )}
          <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
            {siteName}
          </span>
          <SheetTitle
            id="your-team-title"
            className="text-score m-0 leading-tight font-bold tracking-tight"
          >
            Which team is yours?
          </SheetTitle>
          <p id="your-team-line" className="text-lead leading-body text-ink-2 m-0">
            Pick once. This page then answers for your team.
          </p>
        </div>
        {/* The list scrolls inside the sheet. Its end keeps the home bar of an iPhone clear. A press picks a team. An arrow
            key moves the focus and picks nothing, because a pick closes the sheet, and the reader must reach each team first. */}
        <RadioGroup
          aria-labelledby="your-team-title"
          value={chosen === null ? null : String(chosen)}
          onValueChange={(next, details) => {
            if (details.reason !== "item-press" || next === null) return details.cancel();
            choose(Number(next));
          }}
          // oxlint-disable-next-line design/no-arbitrary-value -- the home bar of an iPhone needs the safe-area inset, which no token adds to a step
          className="gap-sp-1 px-sp-3 pt-sp-1 tablet:pb-sp-4 m-0 flex min-h-0 list-none flex-col overflow-y-auto overscroll-contain pb-[calc(var(--spacing-sp-4)+env(safe-area-inset-bottom))]"
        >
          {teams.map((team, index) => {
            return (
              <motion.div
                key={team.id}
                // With motion off, a row shows at once, so a scan of the floor never reads a row in mid-fade.
                initial={off ? false : { opacity: 0, y: 8 }}
                animate={off ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={fadeIn(0.35, 0.12 + staggerOf(index))}
              >
                <Radio
                  value={String(team.id)}
                  className="press min-h-row-touch gap-sp-3 rounded-tile px-sp-3 hover-fine:bg-raised data-checked:border-ink data-checked:bg-raised flex w-full items-center border border-transparent text-left transition-[background-color,border-color,transform] duration-150"
                >
                  {team.avatar ? (
                    <img
                      src={team.avatar}
                      alt=""
                      width={28}
                      height={28}
                      className="size-avatar bg-raised flex-none rounded-full object-cover"
                    />
                  ) : (
                    <span aria-hidden className="size-avatar bg-raised flex-none rounded-full" />
                  )}
                  <span className="text-body min-w-0 flex-1 truncate leading-tight font-semibold">
                    {team.name}
                  </span>
                  <span className="text-meta text-mute flex-none font-mono leading-tight tabular-nums">
                    {team.wins}-{team.losses} · {ordinal(team.rank)}
                  </span>
                  <PickMark />
                </Radio>
              </motion.div>
            );
          })}
        </RadioGroup>
      </SheetContent>
    </Sheet>
  );
}

/* The mark of the picked row: the Radio indicator. The ring fills with ink, then the check draws in (`pick-check` in
   globals.css). The mark has no bounce (decision 07). */
function PickMark() {
  return (
    <RadioIndicator
      keepMounted
      aria-hidden
      className="size-sp-5 border-rule data-checked:border-ink data-checked:bg-ink data-checked:text-card flex flex-none items-center justify-center rounded-full border transition-colors duration-150"
    >
      <svg viewBox="0 0 16 16" className="size-sp-3" fill="none">
        <path
          d="M3.5 8.5l3 3 6-7"
          pathLength={1}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pick-check"
        />
      </svg>
    </RadioIndicator>
  );
}
