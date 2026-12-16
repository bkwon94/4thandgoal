import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

type RawRoster = { roster_id: number; owner_id: string; players: string[] | null };
type RawPlayer = { full_name?: string; position?: string; team?: string | null };
type RawUser = { user_id: string; display_name: string };
type Managers = { managers: { roster_id: number; team: { name: string } }[] };

export type RawTeam = {
  roster_id: number;
  team: string;
  manager: string;
  avatar: null;
  players: {
    player_id: string;
    name: string;
    position: string;
    nfl_team: string;
    headshot: string;
  }[];
};

const clientDir = (client: string) => join(process.cwd(), "..", "..", "clients", client);

function last(dir: string, pattern: RegExp): string {
  const name = readdirSync(dir)
    .filter((entry) => pattern.test(entry))
    .sort()
    .at(-1);
  if (name === undefined) throw new Error(`no folder of ${pattern} in ${dir}`);
  return name;
}

export function latestRaw(client: string): { season: string; raw: string } {
  const data = join(clientDir(client), "data");
  const season = last(data, /^\d{4}$/);
  const week = readdirSync(join(data, season))
    .filter(
      (entry) =>
        /^week-\d{2}$/.test(entry) && existsSync(join(data, season, entry, "raw", "rosters.json")),
    )
    .sort()
    .at(-1);
  if (week === undefined) throw new Error(`no raw rosters in ${join(data, season)}`);
  return { season, raw: join(data, season, week, "raw") };
}

export function rawTeams(client: string, week?: string): RawTeam[] {
  const latest = latestRaw(client);
  const season = latest.season;
  const raw =
    week === undefined ? latest.raw : join(clientDir(client), "data", season, week, "raw");
  const read = <T>(path: string) => JSON.parse(readFileSync(path, "utf8")) as T;
  const rosters = read<RawRoster[]>(join(raw, "rosters.json"));
  const players = read<Record<string, RawPlayer>>(join(raw, "players.json"));
  const users = read<RawUser[]>(join(raw, "users.json"));
  const { managers } = read<Managers>(
    join(clientDir(client), "published", season, "managers.json"),
  );
  return rosters.map((roster) => ({
    roster_id: roster.roster_id,
    team:
      managers.find((m) => m.roster_id === roster.roster_id)?.team.name ??
      `Team ${roster.roster_id}`,
    manager: users.find((u) => u.user_id === roster.owner_id)?.display_name ?? "",
    avatar: null,
    players: (roster.players ?? []).flatMap((id) => {
      const p = players[id];
      return p?.full_name
        ? [
            {
              player_id: id,
              name: p.full_name,
              position: p.position ?? "",
              nfl_team: p.team ?? "FA",
              headshot: "",
            },
          ]
        : [];
    }),
  }));
}
