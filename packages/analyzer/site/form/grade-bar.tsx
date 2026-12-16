"use client";

import { Button } from "@cpc/design/ui/button";

type GradeBarProps = {
  ready: boolean;
  grading: boolean;
  inEditSheet?: boolean;
  level: number;
  onGrade: () => Promise<void>;
};

export function GradeBar({ ready, grading, inEditSheet, level, onGrade }: GradeBarProps) {
  const button = (
    <div className={inEditSheet ? "relative flex-1" : "relative"}>
      <span
        aria-hidden="true"
        data-halo=""
        data-level={level.toFixed(3)}
        style={{ opacity: level }}
        className="-inset-sp-0 rounded-pill bg-accent shadow-orb pointer-events-none absolute overflow-hidden transition-opacity duration-300 ease-out"
      >
        {level > 0 && (
          <span
            data-orbit=""
            // oxlint-disable-next-line design/no-arbitrary-value -- the orbit of the pending bar is a gradient, which no color token holds
            className="absolute top-1/2 left-1/2 aspect-square w-[140%] -translate-x-1/2 -translate-y-1/2 animate-spin bg-[conic-gradient(transparent_0_70%,var(--color-accent-text)_85%,transparent_100%)] [animation-duration:3.4s] motion-reduce:hidden"
          />
        )}
      </span>
      <Button
        variant="plain"
        pending
        disabled={!ready}
        pendingAnnouncement="Grading the trade"
        onClick={() => (grading ? undefined : onGrade())}
        className={`press min-h-touch rounded-pill px-sp-4 text-lead focus-visible:outline-accent disabled:border-rule disabled:bg-raised disabled:text-mute relative w-full border font-bold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed aria-disabled:cursor-progress ${
          grading
            ? "border-rule bg-raised text-mute cursor-progress"
            : "bg-accent text-on-dark cursor-pointer border-transparent"
        }`}
      >
        {grading ? "Grading…" : inEditSheet ? "Regrade the Trade" : "Grade the Trade"}
      </Button>
    </div>
  );

  if (inEditSheet) return button;

  return (
    // oxlint-disable-next-line design/no-arbitrary-value -- the home bar of an iPhone needs the safe-area inset, which no token adds to a step
    <div className="mt-sp-4 max-w-page sticky bottom-[calc(var(--spacing-sp-4)+env(safe-area-inset-bottom))] z-30 mx-auto">
      {button}
    </div>
  );
}
