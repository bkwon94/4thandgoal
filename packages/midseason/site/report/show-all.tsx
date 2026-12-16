"use client";

import { Collapsible, CollapsibleTrigger } from "@cpc/design/ui/collapsible";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@cpc/design/lib/utils";

export const FIRST_ROWS = 5;

export function ShowAll({
  label,
  rows,
  className,
}: {
  label: string;
  rows: ReactNode[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const long = rows.length > FIRST_ROWS;
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="gap-sp-2 flex flex-col">
      <ol id={listId} aria-label={label} className={cn("m-0 list-none p-0", className)}>
        {open || !long ? rows : rows.slice(0, FIRST_ROWS)}
      </ol>
      {long && (
        <CollapsibleTrigger
          aria-controls={listId}
          className="press min-h-touch gap-sp-2 text-meta tracking-caps text-accent-ink flex cursor-pointer items-center self-start bg-transparent p-0 font-mono font-bold"
        >
          {open ? `Show top ${FIRST_ROWS}` : `Show all ${rows.length}`}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            className={cn(
              "size-sp-4 ease-rise transition-transform duration-300",
              open && "rotate-180",
            )}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </CollapsibleTrigger>
      )}
    </Collapsible>
  );
}
