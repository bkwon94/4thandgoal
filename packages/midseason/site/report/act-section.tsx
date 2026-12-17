import type { ReactNode } from "react";
import type { Act } from "../schema/midseason-types";
import { ActTitle } from "./act-title";
import { type Avatars, ChapterPart } from "./chapter-part";

export function ActSection({
  act,
  index,
  avatars,
  finale,
}: {
  act: Act;
  index: number;
  avatars: Avatars;
  finale?: ReactNode;
}) {
  const heading = `${act.key}-heading`;
  return (
    <section
      id={act.key}
      aria-labelledby={heading}
      className="gap-sp-6 flex scroll-mt-[calc(var(--spacing-touch)+1px)] flex-col"
    >
      <ActTitle index={index} title={act.title} headingId={heading} />
      {act.chapters.map((chapter) => (
        <ChapterPart key={chapter.key} chapter={chapter} avatars={avatars} />
      ))}
      {finale}
    </section>
  );
}
