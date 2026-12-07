/**
 * The share bar of a game: the share of the points of the lead side, as a pill bar on the meter wrapper.
 * The hero tone sits in the hero, and the page tone sits on a card. The fill grows once through the shared bar fill.
 * Use it when: a game needs the split of its points between the two sides.
 * Do not use it when: the bar shows one value at its percent. Use `BarFill`.
 */
import { cn } from "@cpc/design/lib/utils";
import { BarFill } from "@cpc/design/parts/bar-fill";
import { Meter } from "@cpc/design/ui/meter";

/* The share of the first score in the total, in percent with one decimal: 100.31 and 98.88 give 50.4.
   A game with no points gives an even split, so the bar never divides by zero. */
export function shareOf(lead: number, other: number): number {
  const total = lead + other;
  return total > 0 ? Math.round((lead / total) * 1000) / 10 : 50;
}

/* The track of each tone. The fill is the accent in both, as a graphic, so it carries no text.
   The root is the track. The shared bar fill stays the fill, so the bar grows once as every bar of the site does. */
const TRACKS = { hero: "bg-rule-dark", page: "bg-raised" } as const;

export function ShareBar({ share, tone }: { share: number; tone: keyof typeof TRACKS }) {
  return (
    <Meter
      value={share}
      // The share has one decimal, so a screen reader reads 50.4%, not a rounded 50%.
      format={{ style: "percent", maximumFractionDigits: 1 }}
      aria-label="Share of the points"
      className={cn("h-sp-1 rounded-pill overflow-hidden", TRACKS[tone])}
    >
      <BarFill pct={share} className="rounded-pill bg-accent block h-full" />
    </Meter>
  );
}
