import type { ReactNode } from "react";
import { DURATION, RISE_EASE } from "@cpc/design/lib/motion";
import { Reveal } from "@cpc/design/parts/reveal";
import type { Blurb } from "../schema/midseason-types";
import { ChapterProse } from "./chapter-prose";
import { stableId } from "@cpc/design/lib/stable-id";

export function ReportChapter({
  id,
  title,
  note,
  level = 3,
  blurb = null,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  level?: 3 | 4;
  blurb?: Blurb | null;
  children?: ReactNode;
}) {
  const heading = `${id}-heading`;
  const Heading = level === 3 ? "h3" : "h4";
  return (
    <section id={id} aria-labelledby={heading}>
      <Reveal duration={DURATION.rise} ease={RISE_EASE} className="gap-sp-3 flex flex-col">
        <div className="gap-x-sp-3 gap-y-sp-1 flex flex-wrap items-baseline justify-between">
          <Heading
            id={heading}
            className={`m-0 leading-tight font-bold ${level === 3 ? "text-stat" : "text-lead"}`}
            {...stableId("heading", id)}
          >
            {title}
          </Heading>
          {note !== undefined && (
            <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
              {note}
            </span>
          )}
        </div>
        {children}
        <ChapterProse blurb={blurb} />
      </Reveal>
    </section>
  );
}
