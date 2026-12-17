import { EMPTY_SIDES, type Sides } from "./trade";

export type Prefill = { team: number; partner: number | null; gives: string[]; gets: string[] };

const ids = (value: string | null) => (value ? value.split(",").filter(Boolean) : []);

export function prefillQuery({ team, partner, gives, gets }: Prefill): string {
  const query = new URLSearchParams({ team: String(team) });
  if (partner !== null) query.set("with", String(partner));
  if (gives.length > 0) query.set("give", gives.join(","));
  if (gets.length > 0) query.set("get", gets.join(","));
  return `?${query.toString()}`;
}

export function readPrefill(search: string): Prefill | null {
  const query = new URLSearchParams(search);
  const team = Number(query.get("team"));
  if (!Number.isInteger(team) || team <= 0) return null;
  const partner = Number(query.get("with"));
  return {
    team,
    partner: Number.isInteger(partner) && partner > 0 && partner !== team ? partner : null,
    gives: ids(query.get("give")),
    gets: ids(query.get("get")),
  };
}

export function prefillSides({ team, partner, gives, gets }: Prefill): Sides {
  const [mine, theirs] = EMPTY_SIDES;
  return [
    {
      id: mine.id,
      rosterId: team,
      gets: gets.map((playerId) => ({ playerId, fromSide: theirs.id })),
    },
    {
      id: theirs.id,
      rosterId: partner,
      gets: gives.map((playerId) => ({ playerId, fromSide: mine.id })),
    },
  ];
}
