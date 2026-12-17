"use client";

import { Button } from "@cpc/design/ui/button";
import { CircleHelpIcon } from "lucide-react";
import { useCloseMenuSheet } from "@cpc/design/shell/menu-sheet";
import { replayTour } from "./tour";

export function TourRow() {
  const closeThen = useCloseMenuSheet();
  return (
    <Button
      variant="plain"
      type="button"
      onClick={() => (closeThen ? closeThen(replayTour) : replayTour())}
      className="press min-h-dock gap-sp-3 rounded-tile px-sp-2 text-ink hover-fine:bg-raised flex w-full items-center text-left"
    >
      <span
        aria-hidden
        className="size-touch rounded-tile bg-raised text-ink-2 flex flex-none items-center justify-center"
      >
        <CircleHelpIcon className="size-sp-5" />
      </span>
      <span className="text-body truncate leading-tight font-semibold">Show the tour</span>
    </Button>
  );
}

export function TourButton() {
  return (
    <Button
      variant="plain"
      type="button"
      aria-label="Show the tour"
      onClick={replayTour}
      className="press size-touch text-ink hover-fine:text-accent-ink desktop:flex hidden flex-none items-center justify-center [@media(scripting:none)]:hidden"
    >
      <CircleHelpIcon aria-hidden className="size-sp-5" />
    </Button>
  );
}
