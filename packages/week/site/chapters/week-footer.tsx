import { cn } from "@cpc/design/lib/utils";
import type { WeekSummary } from "../schema/week-types";

function WeekLink({ week, rel }: { week: WeekSummary; rel: "prev" | "next" }) {
  return (
    <a
      href={week.href}
      rel={rel}
      className={cn(
        "press min-h-touch gap-sp-1 rounded-card border-rule bg-card p-sp-4 text-ink hover-fine:border-accent flex flex-col border no-underline",
        rel === "next" && "items-end text-right",
      )}
    >
      <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
        {rel === "prev" ? "Previous" : "Next"}
      </span>
      <b className="text-lead leading-tight">Week {week.number}</b>
      <span className="text-meta text-mute tabular-nums">{week.dates}</span>
    </a>
  );
}

export function WeekFooter({
  prior,
  next,
}: {
  prior: WeekSummary | null;
  next: WeekSummary | null;
}) {
  return (
    <nav aria-label="Weeks">
      <ul className="gap-sp-2 m-0 grid list-none grid-cols-2 p-0">
        <li>{prior && <WeekLink week={prior} rel="prev" />}</li>
        <li>{next && <WeekLink week={next} rel="next" />}</li>
      </ul>
    </nav>
  );
}
