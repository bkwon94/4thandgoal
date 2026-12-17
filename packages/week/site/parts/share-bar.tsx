import { cn } from "@cpc/design/lib/utils";
import { BarFill } from "@cpc/design/parts/bar-fill";
import { Meter } from "@cpc/design/ui/meter";

export function shareOf(lead: number, other: number): number {
  const total = lead + other;
  return total > 0 ? Math.round((lead / total) * 1000) / 10 : 50;
}

const TRACKS = { hero: "bg-rule-dark", page: "bg-raised" } as const;

export function ShareBar({ share, tone }: { share: number; tone: keyof typeof TRACKS }) {
  return (
    <Meter
      value={share}
      format={{ style: "percent", maximumFractionDigits: 1 }}
      aria-label="Share of the points"
      className={cn("h-sp-1 rounded-pill overflow-hidden", TRACKS[tone])}
    >
      <BarFill pct={share} className="rounded-pill bg-accent block h-full" />
    </Meter>
  );
}
