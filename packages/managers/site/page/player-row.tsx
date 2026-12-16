import type { ReactNode } from "react";
import { num } from "@cpc/design/format/format";
import type { ManagerPlayer } from "../schema/manager-types";
import { PhotoFrame } from "@cpc/design/parts/photo-frame";
import { sleeperHeadshot } from "@cpc/league/images";
import { stableId } from "@cpc/design/lib/stable-id";

export function playerMetaLine(player: ManagerPlayer, ...parts: string[]): string {
  return [player.position, ...parts].filter(Boolean).join(" · ");
}

// WARNING: The Sleeper CDN has no DEF headshot, so a DEF gets null and the frame shows initials, not a broken image.
function photoOf(player: ManagerPlayer): string | null {
  return player.position === "DEF" ? null : sleeperHeadshot(player.player_id);
}

export function PlayerRow({
  player,
  meta,
  points,
  under,
  stable,
}: {
  player: ManagerPlayer;
  meta: string;
  points: number;
  under: string;
  stable?: string;
}) {
  return (
    <li
      className="gap-sp-2 border-rule py-sp-2 flex items-center border-t tabular-nums first:border-t-0"
      {...(stable ? stableId(stable) : {})}
    >
      <PhotoFrame src={photoOf(player)} name={player.name} decorative />
      <span className="flex min-w-0 flex-1 flex-col">
        <b data-line className="overflow-hidden font-extrabold text-ellipsis whitespace-nowrap">
          {player.name}
        </b>
        <Quiet>{meta}</Quiet>
      </span>
      <span className="flex flex-none flex-col items-end">
        <span data-line className="text-body font-extrabold">
          {num(points)}
        </span>
        <Quiet>{under}</Quiet>
      </span>
    </li>
  );
}

function Quiet({ children }: { children: ReactNode }) {
  return (
    <span data-line className="text-meta text-mute">
      {children}
    </span>
  );
}

export function PlayerRows({ empty, children }: { empty: string; children: ReactNode[] }) {
  if (children.length === 0) return <div className="text-body text-mute m-0">{empty}</div>;
  return <ol className="text-row m-0 list-none p-0 leading-tight">{children}</ol>;
}
