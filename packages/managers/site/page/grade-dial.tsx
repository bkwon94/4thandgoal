"use client";

import { inView } from "framer-motion";
import { useEffect, useRef } from "react";
import { VIEW_MARGIN } from "@cpc/design/parts/reveal";
import { ordinal } from "@cpc/design/format/format";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { cn } from "@cpc/design/lib/utils";
import type { GradePart } from "../schema/manager-types";
import { GRADE_WEIGHTS } from "./grade-weights";
import { PART_NAMES } from "./part-names";

const SIZE = 100;
const HEIGHT = SIZE * 0.72;
const CENTER = SIZE / 2;
const SWEEP = 210;
const RADIUS = SIZE * 0.38;
const BLADE_W = SIZE * 0.07;
const BLADE_H = SIZE * 0.14;
const BLADE_STAGGER_MS = 22;

export function litCount(rank: number, teams: number): number {
  return Math.max(0, Math.min(teams, teams + 1 - rank));
}

function arcName(part: GradePart, teams: number): string {
  return `${PART_NAMES[part.key]}: ${ordinal(part.rank)} of ${teams}, ${GRADE_WEIGHTS[part.key]}% of the grade`;
}

// WARNING: Tailwind finds only class names spelled in full, so each wait class repeats the unlit color.
const TONES = {
  page: {
    off: "bg-bar-off",
    wait: "group-data-[wait]:bg-bar-off",
    ink: "text-ink",
    mute: "text-mute",
  },
  hero: {
    off: "bg-rule-dark",
    wait: "group-data-[wait]:bg-rule-dark",
    ink: "text-on-dark",
    mute: "text-on-dark-2",
  },
} as const;

type Tone = keyof typeof TONES;

type ArcProps = {
  part: GradePart;
  teams: number;
  size: "small" | "large";
  off: boolean;
  tone: Tone;
};

function Arc({ part, teams, size, off, tone }: ArcProps) {
  const colors = TONES[tone];
  const lit = litCount(part.rank, teams);
  const step = teams > 1 ? SWEEP / (teams - 1) : 0;
  const large = size === "large";
  return (
    <div
      role="img"
      aria-label={arcName(part, teams)}
      className="flex flex-col items-center text-center"
    >
      {
        // WARNING: axe reads no contrast for text over an SVG node, so the blades are HTML boxes and not SVG.
      }
      <div
        className={cn("relative w-full", large ? "max-w-[10rem]" : "max-w-[6rem]")}
        style={{ aspectRatio: `${SIZE} / ${HEIGHT}` }}
      >
        {Array.from({ length: teams }, (_, i) => {
          const on = i < lit;
          return (
            <span
              key={i}
              data-blade
              data-on={on}
              className={cn(
                "rounded-pill absolute transition-[background-color] duration-240 ease-[cubic-bezier(0.4,0,0.2,1)]",
                on ? cn("bg-accent", colors.wait) : colors.off,
              )}
              style={{
                left: `${((CENTER - BLADE_W / 2) / SIZE) * 100}%`,
                top: `${((CENTER - RADIUS - BLADE_H / 2) / HEIGHT) * 100}%`,
                width: `${(BLADE_W / SIZE) * 100}%`,
                height: `${(BLADE_H / HEIGHT) * 100}%`,
                transformOrigin: `50% ${((RADIUS + BLADE_H / 2) / BLADE_H) * 100}%`,
                transform: `rotate(${-SWEEP / 2 + i * step}deg)`,
                transitionDelay: `${i * BLADE_STAGGER_MS}ms`,
              }}
            />
          );
        })}
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center leading-none">
          <span
            className={cn(
              "font-extrabold tabular-nums",
              colors.ink,
              large ? "text-score" : "text-row",
            )}
          >
            {ordinal(part.rank)}
          </span>
          {large && (
            <span
              className={cn("mt-sp-1 text-meta tabular-nums", colors.mute)}
            >{`of ${teams}`}</span>
          )}
        </div>
      </div>
      <div className={cn("mt-sp-2 text-meta leading-tight font-semibold", colors.ink)}>
        {PART_NAMES[part.key]}
      </div>
      <div className={cn("text-meta leading-tight tabular-nums", colors.mute)}>
        {large ? `${GRADE_WEIGHTS[part.key]}% of the grade` : `${GRADE_WEIGHTS[part.key]}%`}
      </div>
    </div>
  );
}

type GradeDialProps = {
  parts: GradePart[];
  teams: number;
  size?: "small" | "large";
  tone?: Tone;
};

export function GradeDial({ parts, teams, size = "large", tone = "page" }: GradeDialProps) {
  const off = useMotionOff();
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = ref.current;
    if (off || !list || typeof IntersectionObserver === "undefined") return;
    list.setAttribute("data-wait", "");
    const unwatch = inView(list, () => list.removeAttribute("data-wait"), { margin: VIEW_MARGIN });
    return () => {
      unwatch();
      list.removeAttribute("data-wait");
    };
  }, [off]);
  return (
    <ul
      ref={ref}
      aria-label="Grade Dial"
      className={cn(
        "group m-0 grid list-none p-0",
        size === "large" ? "gap-x-sp-4 gap-y-sp-6 grid-cols-3" : "gap-sp-2 grid-cols-3",
      )}
    >
      {parts.map((part) => (
        <li key={part.key}>
          <Arc part={part} teams={teams} size={size} off={off} tone={tone} />
        </li>
      ))}
    </ul>
  );
}
