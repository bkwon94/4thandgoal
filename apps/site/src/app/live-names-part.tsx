"use client";

import { usePathname } from "next/navigation";
import { LiveNames, type PublishedTeam } from "@cpc/league/live-names";

const MIDSEASON = /^\/\d{4}\/midseason\//;

export function LiveNamesPart({
  leagueId,
  teams,
}: {
  leagueId: string | null;
  teams: PublishedTeam[];
}) {
  const path = usePathname() ?? (typeof window === "undefined" ? "" : window.location.pathname);
  if (leagueId === null) return null;
  return <LiveNames leagueId={leagueId} teams={teams} on={!MIDSEASON.test(path)} />;
}
