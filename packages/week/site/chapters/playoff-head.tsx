/**
 * The head of a playoff week with no champion yet: the week, the round of the playoffs as the title, and the dates.
 * It replaces the hero of a regular week, so the bracket starts high on a phone.
 */
import { stableId } from "@cpc/design/lib/stable-id";

const twoDigits = (week: number) => String(week).padStart(2, "0");

export function PlayoffHead({
  week,
  dates,
  round,
}: {
  week: number;
  dates: string;
  round: string;
}) {
  return (
    <header className="gap-sp-1 flex flex-col" {...stableId("playoff-head", week)}>
      <span className="text-meta tracking-caps text-accent-ink font-mono leading-tight font-bold uppercase">
        {`Week ${twoDigits(week)} // Playoffs`}
      </span>
      <h1 className="text-headline m-0 leading-tight font-light tracking-tight text-balance">
        {round}
      </h1>
      <span className="text-meta text-mute leading-tight tabular-nums">{dates}</span>
    </header>
  );
}
