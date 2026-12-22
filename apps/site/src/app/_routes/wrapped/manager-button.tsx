"use client";

import { getYourTeam } from "@cpc/analyzer/lib/your-team";
import type { StoreSeasons } from "@cpc/league/stored-season";
import { WrappedTile } from "@cpc/wrapped/home/wrapped-home";
import { yourWrappedLabel } from "@cpc/wrapped/labels";
import { openWrapped, WrappedLauncher } from "@cpc/wrapped/launcher";

export function ManagerButton({
  season,
  rosterId,
  src,
  avatars,
  seasons,
}: {
  season: string;
  rosterId: number;
  src: string;
  avatars: Record<string, string>;
  seasons: StoreSeasons;
}) {
  return (
    <div className="pt-sp-4">
      <WrappedTile
        ground="brand"
        mark={season}
        title={yourWrappedLabel(season)}
        line="This team's season, card by card."
        onPress={() => openWrapped(String(rosterId))}
      />
      <WrappedLauncher src={src} avatars={avatars} yourTeam={() => getYourTeam(seasons)} />
    </div>
  );
}
