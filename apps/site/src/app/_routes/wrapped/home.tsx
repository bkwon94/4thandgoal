import { storeSeasons } from "@/lib/config";
import { clientValues } from "@/generated/client-values";
import { loadWrapped } from "@/lib/data/wrapped-data";
import { Launcher } from "./launcher";

export function HomeOverlay() {
  const wrapped = loadWrapped(String(clientValues.season));
  if (!wrapped) return null;
  return <Launcher src={wrapped.src} avatars={wrapped.avatars} seasons={storeSeasons} />;
}
