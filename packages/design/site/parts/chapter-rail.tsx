/**
 * The chapter rail: the list of the weekly report's chapters beside the page column from the rail tier.
 * It is the client island of the week page. It links each chapter by its id and marks the chapter in view.
 * Use it when: a week page needs links to its chapters beside the column.
 * Do not use it when: the page has no chapters to link.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/utils";

export type RailChapter = { id: string; label: string };

const BAND = 0.3;

const BAND_INSET = 8;

function bandMargin(): string {
  const bar = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  return `-${bar + BAND_INSET}px 0px -${(1 - BAND) * 100}% 0px`;
}

export function ChapterRail({ chapters }: { chapters: RailChapter[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  const inBand = useRef(new Set<string>());

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const band = inBand.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) band.add(entry.target.id);
          else band.delete(entry.target.id);
        }
        const last = chapters.findLast(({ id }) => band.has(id));
        if (last) setCurrent(last.id);
      },
      { rootMargin: bandMargin() },
    );
    for (const { id } of chapters) {
      const chapter = document.getElementById(id);
      if (chapter) observer.observe(chapter);
    }
    return () => {
      observer.disconnect();
      band.clear();
    };
  }, [chapters]);

  return (
    <nav
      aria-label="Chapters"
      className="mr-rail-gap w-rail py-sp-5 rail:block top-band-height sticky col-start-1 row-start-1 hidden self-start justify-self-end"
    >
      <ul className="m-0 list-none p-0">
        {chapters.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={current === id ? "location" : undefined}
              className={cn(
                "min-h-touch py-sp-1 text-label flex items-center leading-tight font-bold tracking-wide uppercase transition-colors",
                current === id ? "text-accent-ink" : "text-mute hover-fine:text-ink",
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
