/**
 * The grade letter of the manager hero as a button, and the popover it opens with the grade in words and the rank on each part.
 * A click, a tap, or the keyboard opens it, never a hover alone, so it works the same on a phone and on a desktop.
 */
"use client";

import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@cpc/design/ui/popover";
import { ordinal } from "@cpc/design/format/format";
import type { ManagerGrade } from "../schema/manager-types";
import { PART_NAMES } from "./part-names";
import { stableId, textId } from "@cpc/design/lib/stable-id";

/* The quiet mark beside the Grade label: a circled "i" that tells the letter opens more.
   It is an image with no text, so the label text stays "Grade". The button carries the name, so the mark is hidden from a screen reader. */
export function GradeMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="ml-sp-1 text-mute inline-block size-[1em] align-[-0.125em]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="8" cy="8" r="6.75" />
      <path d="M8 7.25v4" strokeLinecap="round" />
      <circle cx="8" cy="4.75" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function GradePopover({ grade, teams }: { grade: ManagerGrade; teams: number }) {
  return (
    // Focus stays inside the open popover, as it does in the Past Weeks one. The page still scrolls and takes a tap outside.
    // The popover renders in the body, so it takes the type of the page and not the display type of the letter around the trigger.
    <Popover
      modal="trap-focus"
      container={typeof document === "undefined" ? undefined : document.body}
    >
      {/* The button keeps the look of the plain letter: the size, the weight, and the color come from the number around it.
          It sits in the hero, so it needs no plate, and it is a full tap target on each side. */}
      <PopoverTrigger
        aria-label={`Grade ${grade.letter}, how the grade reads`}
        className="press min-w-touch focus-visible:outline-accent cursor-pointer border-0 font-[inherit] leading-[inherit] text-inherit focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {grade.letter}
      </PopoverTrigger>
      {/* The wrapper owns the scale and the fade from the letter. The collision padding keeps the popover
          one gutter inside the viewport, and the width never runs past two gutters on a phone.
          The fallback puts the popover above the letter at the trigger edge with no rounding, so a flipped popover
          lands on the same pixel row as a top rounded as a whole. The `flip-y` fallback of ui-sdk can land 1 px off. */}
      <PopoverContent
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="gap-sp-4 p-sp-4 w-[min(20rem,calc(100vw-2*var(--spacing-gutter)))] rounded-none [position-try-fallbacks:block-start_span-inline-end]!"
      >
        <PopoverTitle className="text-meta tracking-caps text-mute m-0 leading-tight font-semibold uppercase">
          How The Grade Reads
        </PopoverTitle>
        {/* The read comes first: the grade in words, from the pipeline, so a reader gets the gist before the ranks. */}
        <p className="text-body text-ink m-0" {...textId("blurb", grade.read)}>
          {grade.read}
        </p>
        {/* One line per part. The rank is the one emphasis, so the part name and "of 12" stay quiet. */}
        <ul className="gap-sp-2 text-body text-ink-2 m-0 flex list-none flex-col p-0 tabular-nums">
          {grade.parts.map((part) => (
            <li key={part.key} {...stableId("grade-part", part.key)}>
              {`${PART_NAMES[part.key]} · `}
              <span className="text-ink font-semibold">{ordinal(part.rank)}</span>
              <span className="text-mute">{` of ${teams}`}</span>
            </li>
          ))}
        </ul>
        {/* The popover traps focus, so it keeps a close control that a touch screen reader can use to leave it.
            A keyboard closes the popover with Escape, so Tab skips the control, and it shows to no one. */}
        <PopoverClose tabIndex={-1} className="sr-only">
          Close How The Grade Reads
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
}
