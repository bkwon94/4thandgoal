"use client";

import { Avatar } from "@cpc/league/avatar";
import { initialsOf } from "@cpc/league/initials";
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

const PICK_BEAT_MS = 420;

function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th"}`;
}

export function TeamSheet({
  siteName,
  teams,
  current,
  onPick,
  onClose,
  line = "Pick once. This page then answers for your team.",
  className = "",
}: {
  siteName: string;
  teams: DoorTeam[];
  current: number | null;
  onPick: (id: number) => void;
  onClose?: () => void;
  line?: string;
  className?: string;
}) {
  const off = useMotionOff();
  const [chosen, setChosen] = useState<number | null>(current);
  const [open, setOpen] = useState(true);
  const picked = useRef<number | null>(null);

  const choose = (id: number) => {
    if (chosen !== null && chosen !== current) return;
    setChosen(id);
    picked.current = id;
    window.setTimeout(() => setOpen(false), PICK_BEAT_MS);
  };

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
        className={`max-w-sheet rounded-t-hero border-rule bg-card shadow-sheet tablet:max-h-[80dvh] mx-auto flex max-h-[88dvh] w-full flex-col border border-b-0 ${className}`}
      >
        <SheetGrip className="mt-sp-2 w-sp-6 h-sp-1" />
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
            {line}
          </p>
        </div>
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
                initial={off ? false : { opacity: 0, y: 8 }}
                animate={off ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={fadeIn(0.35, 0.12 + staggerOf(index))}
              >
                <Radio
                  value={String(team.id)}
                  className="press min-h-row-touch gap-sp-3 rounded-tile px-sp-3 hover-fine:bg-raised data-checked:border-ink data-checked:bg-raised flex w-full items-center border border-transparent text-left transition-[background-color,border-color,transform] duration-150"
                >
                  {team.avatar ? (
                    <Avatar
                      src={team.avatar}
                      className="bg-raised flex-none rounded-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden
                      data-initials
                      className="size-avatar bg-raised text-meta text-ink-2 flex flex-none items-center justify-center rounded-full font-bold"
                    >
                      {initialsOf(team.name)}
                    </span>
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
