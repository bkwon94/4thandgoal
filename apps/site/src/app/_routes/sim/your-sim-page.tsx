"use client";

import { useEffect, useState } from "react";
import { whatIfApi } from "@cpc/sim/lib/what-if-api";
import { SimPage, type Avatars } from "@cpc/sim/page/sim-page";
import { TeamPick } from "@cpc/sim/page/team-pick";
import type { WeekSim } from "@cpc/sim/schema/sim-types";
import { getYourTeam, setYourTeam } from "@/app/front-door/your-team-store";
import { simTarget } from "@/lib/config";

const whatIf = whatIfApi(simTarget);

export function YourSimPage({ sim, avatars }: { sim: WeekSim; avatars: Avatars }) {
  // WARNING: React hydration needs the first client render to match the static HTML, so local storage is read only after mount.
  const [you, setYou] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    const kept = getYourTeam();
    setYou(kept !== null && kept in sim.pages ? kept : null);
  }, [sim]);

  if (you === undefined) return <div aria-busy="true" className="min-h-dvh" />;
  if (you === null) {
    return (
      <TeamPick
        sim={sim}
        onPick={(id) => {
          setYourTeam(id);
          setYou(id);
        }}
      />
    );
  }
  return (
    <SimPage
      sim={sim}
      you={you}
      avatars={avatars}
      whatIf={whatIf}
      onYou={(id) => {
        setYourTeam(id);
        setYou(id);
      }}
    />
  );
}
