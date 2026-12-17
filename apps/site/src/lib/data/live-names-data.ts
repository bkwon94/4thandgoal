import type { PublishedTeam } from "@cpc/league/live-names";
import { listWeeks, loadWeek } from "./week-data";

export function publishedTeams(season: number): PublishedTeam[] {
  const weeks = listWeeks()
    .filter((ref) => ref.season === String(season))
    .reverse();
  const teams = new Map<number, PublishedTeam>();
  for (const ref of weeks) {
    for (const team of Object.values(loadWeek(ref.season, ref.week).teams)) {
      const known = teams.get(team.roster_id);
      if (!known)
        teams.set(team.roster_id, {
          rosterId: team.roster_id,
          names: [team.name],
          avatarUrl: team.avatar_url,
        });
      else if (!known.names.includes(team.name)) known.names.push(team.name);
    }
  }
  return [...teams.values()];
}
