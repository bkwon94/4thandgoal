"use client";

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@cpc/design/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import type { Bullet, Mark as MarkKind } from "../lib/analyze-types";
import { cn } from "@cpc/design/lib/utils";
import { stableId } from "@cpc/design/lib/stable-id";

const MARKS = {
  for: { symbol: "▲", band: "For", color: "text-accent-ink" },
  against: { symbol: "▼", band: "Against", color: "text-ink" },
  even: { symbol: "–", band: "Even", color: "text-mute" },
} as const;

const BAND_ORDER: readonly MarkKind[] = ["for", "against", "even"];

function Mark({ mark }: { mark: MarkKind }) {
  const shown = MARKS[mark];
  return (
    <span className={cn("text-center font-black", shown.color)}>
      <span aria-hidden="true">{shown.symbol}</span>
      <span className="sr-only">{mark}</span>
    </span>
  );
}

function BulletRow({
  bullet,
  idBase,
  index,
}: {
  bullet: Bullet;
  idBase: string | number;
  index: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li
      {...stableId("bullet", idBase, index)}
      data-open={open}
      className="group/row border-rule border-b last:border-b-0"
    >
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="press min-h-touch gap-x-sp-1 px-sp-1 py-sp-2 text-lead text-ink-2 focus-visible:outline-accent grid w-full cursor-pointer grid-cols-[var(--spacing-sp-4)_minmax(0,1fr)_auto] items-start text-left focus-visible:outline-2 focus-visible:-outline-offset-2">
          <Mark mark={bullet.mark} /> <span data-bullet-text>{bullet.text}</span>
          <ChevronDown
            aria-hidden="true"
            className="mt-sp-0 size-sp-5 text-mute transition-transform duration-250 ease-out group-data-[open=true]/row:[transform:scaleY(-1)] motion-reduce:transition-none [&_path]:[vector-effect:non-scaling-stroke]"
          />
        </CollapsibleTrigger>
        <CollapsiblePanel grow>
          <p className="pr-sp-1 pb-sp-3 pl-sp-6 text-meta text-mute m-0">{bullet.fact_text}</p>
        </CollapsiblePanel>
      </Collapsible>
    </li>
  );
}

function Band({
  mark,
  rows,
  idBase,
}: {
  mark: MarkKind;
  rows: { bullet: Bullet; index: number }[];
  idBase: string | number;
}) {
  const headingId = useId();
  return (
    <div role="group" aria-labelledby={headingId}>
      <div
        id={headingId}
        className={cn("mb-sp-1 text-label tracking-caps font-bold uppercase", MARKS[mark].color)}
      >
        {MARKS[mark].band}
      </div>
      <ul className="border-ink m-0 list-none border-t-2 p-0">
        {rows.map(({ bullet, index }) => (
          <BulletRow
            key={`${bullet.fact_id}-${index}`}
            bullet={bullet}
            idBase={idBase}
            index={index}
          />
        ))}
      </ul>
    </div>
  );
}

export function BulletRows({ bullets, idBase }: { bullets: Bullet[]; idBase: string | number }) {
  const indexed = bullets.map((bullet, index) => ({ bullet, index }));
  return (
    <div className="max-w-measure gap-sp-4 flex flex-col">
      {BAND_ORDER.map((mark) => {
        const rows = indexed.filter(({ bullet }) => bullet.mark === mark);
        return rows.length > 0 ? <Band key={mark} mark={mark} rows={rows} idBase={idBase} /> : null;
      })}
    </div>
  );
}
