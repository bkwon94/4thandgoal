"use client";

import { getYourTeam } from "@cpc/analyzer/lib/your-team";
import type { StoreSeasons } from "@cpc/league/stored-season";
import { WrappedLauncher } from "@cpc/wrapped/launcher";

export function Launcher({
  src,
  avatars,
  seasons,
}: {
  src: string;
  avatars: Record<string, string>;
  seasons: StoreSeasons;
}) {
  return <WrappedLauncher src={src} avatars={avatars} yourTeam={() => getYourTeam(seasons)} />;
}
