import { ArrowRightIcon } from "lucide-react";
import { cn } from "@cpc/design/lib/utils";
import type { TeamTile } from "./tile";

const TILE_LABEL = "font-mono text-meta leading-tight font-bold tracking-caps uppercase";

export function SimTile({
  tile,
  fact,
  href,
}: {
  tile: TeamTile | null;
  fact: string | null;
  href: string;
}) {
  return (
    <a
      href={href}
      data-tile={tile === null ? "fact" : "team"}
      className="press group gap-sp-3 rounded-card border-rule bg-card p-sp-4 text-ink flex min-w-0 flex-col border no-underline"
    >
      {tile === null ? (
        <span className="gap-sp-1 flex flex-col">
          <span className={cn(TILE_LABEL, "text-mute")}>The league</span>
          <span className="text-lead leading-tight font-bold text-balance">
            {fact ?? "Pick your team to see your odds."}
          </span>
        </span>
      ) : (
        <span className="gap-sp-1 flex flex-col">
          <span className={cn(TILE_LABEL, "text-mute")}>{tile.label}</span>
          <span className="text-stat leading-stat font-mono font-bold tabular-nums">
            {tile.odds}
          </span>
          <span className="text-body leading-body text-ink-2 text-pretty">{tile.line}</span>
        </span>
      )}
      <span className="gap-sp-2 text-body text-accent-ink flex items-center self-start leading-tight font-semibold">
        <span>Open The Race</span>
        <ArrowRightIcon
          aria-hidden
          className="size-sp-4 group-hover:translate-x-sp-0 transition-transform duration-150 ease-out motion-reduce:transition-none"
          strokeWidth={2.25}
        />
      </span>
    </a>
  );
}
