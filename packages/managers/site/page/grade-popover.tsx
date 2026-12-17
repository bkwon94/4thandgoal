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
    <Popover
      modal="trap-focus"
      container={typeof document === "undefined" ? undefined : document.body}
    >
      <PopoverTrigger
        aria-label={`Grade ${grade.letter}, how the grade reads`}
        className="press min-w-touch focus-visible:outline-accent cursor-pointer border-0 font-[inherit] leading-[inherit] text-inherit focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {grade.letter}
      </PopoverTrigger>
      {
        // WARNING: ui-sdk flip-y fallback can land the flipped popover 1 px off, so this custom position-try fallback keeps it on the trigger edge.
      }
      <PopoverContent
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="gap-sp-4 p-sp-4 w-[min(20rem,calc(100vw-2*var(--spacing-gutter)))] rounded-none [position-try-fallbacks:block-start_span-inline-end]!"
      >
        <PopoverTitle className="text-meta tracking-caps text-mute m-0 leading-tight font-semibold uppercase">
          How The Grade Reads
        </PopoverTitle>
        <p className="text-body text-ink m-0" {...textId("blurb", grade.read)}>
          {grade.read}
        </p>
        <ul className="gap-sp-2 text-body text-ink-2 m-0 flex list-none flex-col p-0 tabular-nums">
          {grade.parts.map((part) => (
            <li key={part.key} {...stableId("grade-part", part.key)}>
              {`${PART_NAMES[part.key]} · `}
              <span className="text-ink font-semibold">{ordinal(part.rank)}</span>
              <span className="text-mute">{` of ${teams}`}</span>
            </li>
          ))}
        </ul>
        <PopoverClose tabIndex={-1} className="sr-only">
          Close How The Grade Reads
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
}
