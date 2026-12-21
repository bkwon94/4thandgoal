"use client";

import { useEffect, useState } from "react";
import { getYourTeam, setYourTeam } from "@cpc/analyzer/lib/your-team";
import type { StoreSeasons } from "@cpc/league/stored-season";
import { WrappedHome } from "@cpc/wrapped/home/wrapped-home";
import { openWrapped, WrappedLauncher } from "@cpc/wrapped/launcher";
import type { WrappedHome as HomeData } from "@/lib/data/wrapped-data";
import { TeamSheet } from "@/app/front-door/team-sheet";

export function HomeView({
  home,
  siteName,
  seasons,
}: {
  home: HomeData;
  siteName: string;
  seasons: StoreSeasons;
}) {
  const [yours, setYours] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  useEffect(() => setYours(getYourTeam(seasons)), [seasons]);
  const team = home.teams.find((each) => each.id === yours) ?? null;

  const openYours = () => {
    const stored = getYourTeam(seasons);
    if (stored === null) setPicking(true);
    else openWrapped(String(stored));
  };

  const pick = (id: number) => {
    setYourTeam(id, seasons.season);
    setYours(id);
    setPicking(false);
    openWrapped(String(id));
  };

  return (
    <>
      <WrappedHome
        season={home.season}
        leagueName={home.leagueName}
        yourTeam={team && { name: team.name, avatar: team.avatar }}
        onYours={openYours}
        onLeague={() => openWrapped("league")}
      />
      {picking ? (
        <TeamSheet
          siteName={siteName}
          teams={home.teams}
          current={null}
          line="Pick once. Your season then plays."
          className="dark"
          onPick={pick}
          onClose={() => setPicking(false)}
        />
      ) : null}
      <WrappedLauncher
        src={home.src}
        avatars={home.avatars}
        yourTeam={() => getYourTeam(seasons)}
      />
    </>
  );
}
