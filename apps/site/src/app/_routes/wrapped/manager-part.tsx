import { clientValues } from "@/generated/client-values";
import { storeSeasons } from "@/lib/config";
import { loadWrapped } from "@/lib/data/wrapped-data";
import { ManagerButton } from "./manager-button";

export function ManagerPart({ season, rosterId }: { season: string; rosterId: number }) {
  if (season !== String(clientValues.season)) return null;
  const wrapped = loadWrapped(season);
  if (!wrapped) return null;
  return (
    <ManagerButton
      season={season}
      rosterId={rosterId}
      src={wrapped.src}
      avatars={wrapped.avatars}
      seasons={storeSeasons}
    />
  );
}
