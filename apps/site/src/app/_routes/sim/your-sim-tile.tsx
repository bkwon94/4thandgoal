"use client";

import { useEffect, useState } from "react";
import { SimTile } from "@cpc/sim/tile/sim-tile";
import type { SimTileData } from "@cpc/sim/tile/tile";
import { getYourTeam } from "@/app/front-door/your-team-store";

export function YourSimTile({ data, href }: { data: SimTileData; href: string }) {
  // WARNING: React hydration needs the first client render to match the static HTML, so local storage is read only after mount.
  const [you, setYou] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    const kept = getYourTeam();
    setYou(kept !== null && kept in data.teams ? kept : null);
  }, [data]);
  const tile = you === undefined || you === null ? null : data.teams[you];
  return (
    <div
      data-ready={you !== undefined}
      className="opacity-0 transition-opacity duration-200 ease-out data-[ready=true]:opacity-100 motion-reduce:transition-none"
    >
      <SimTile tile={tile} fact={data.fact} href={href} />
    </div>
  );
}
