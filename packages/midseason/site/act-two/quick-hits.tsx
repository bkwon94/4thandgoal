import { ReportChapter } from "../report/report-chapter";
import type { QuickHitsChapter } from "../schema/midseason-types";
import { Injuries } from "./injuries";
import { Lineup } from "./lineup";

export function QuickHits({ chapter }: { chapter: QuickHitsChapter }) {
  return (
    <ReportChapter id={chapter.key} title={chapter.title}>
      <div className="gap-sp-5 flex flex-col">
        {chapter.chapters.map((part) =>
          part.key === "lineup" ? (
            <Lineup key={part.key} chapter={part} level={4} />
          ) : (
            <Injuries key={part.key} chapter={part} level={4} />
          ),
        )}
      </div>
    </ReportChapter>
  );
}
