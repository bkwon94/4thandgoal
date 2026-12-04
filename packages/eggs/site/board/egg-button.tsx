/**
 * The egg button: a 44px icon link beside the theme button in the top band of every page, which opens the egg board.
 * Its red badge is the count of eggs left to find. The egg board is no menu item, so the menu keeps its five items.
 */
"use client";

import type { EggsApi } from "../lib/api";
import { useHuntBoard } from "./use-board";

type EggButtonProps = {
  // The count of eggs left to find, or null before the board loads. With null the button shows no badge.
  left: number | null;
  // The href of the egg board. The app layer builds it.
  href: string;
};

/* The name says the count, so a screen reader user hears the badge too. */
function nameOf(left: number | null): string {
  if (left === null) return "Egg board";
  return `Egg board, ${left} ${left === 1 ? "egg" : "eggs"} left to find`;
}

export function EggButton({ left, href }: EggButtonProps) {
  return (
    <a
      href={href}
      aria-label={nameOf(left)}
      className="press size-touch text-ink hover-fine:text-accent-ink relative flex flex-none items-center justify-center no-underline"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-sp-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      >
        <path d="M12 2.5c4 0 7 7.5 7 11.5a7 7 0 0 1-14 0c0-4 3-11.5 7-11.5z" />
        <path d="M7.2 13.2l2.2-1.5 2.6 1.8 2.6-1.8 2.2 1.5" strokeLinecap="round" />
      </svg>
      {left !== null && (
        <span className="top-sp-0 h-sp-5 min-w-sp-5 rounded-pill border-page bg-accent px-sp-1 text-meta text-on-dark absolute right-0 flex items-center justify-center border-2 font-mono leading-none font-bold tabular-nums">
          {left}
        </span>
      )}
    </a>
  );
}

/* The egg button of the top band: it reads the count left from the API at each visit. While the board loads, when the
   call fails, and before the first egg drop, it holds an empty slot of the size of the button, so the hunt stays hidden
   until it starts. The answer of the API comes after the first paint, and the slot keeps the theme button and the pill
   bar in place when the button fills it. */
export function EggButtonScreen({ api, href }: { api: EggsApi; href: string }) {
  const board = useHuntBoard(api);
  return board === null ? (
    <span aria-hidden="true" data-egg-slot="" className="size-touch flex-none" />
  ) : (
    <EggButton left={board.counts.left} href={href} />
  );
}
