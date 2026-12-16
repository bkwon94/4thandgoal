import { inSeason, type StoreSeasons } from "@cpc/league/stored-season";

export const OPENED_KEY = "cpc.opened-topics";

type Opened = Record<string, { season?: number; week: number; topics: Record<string, string> }>;

function readAll(): Opened {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(OPENED_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Opened) : {};
  } catch {
    return {};
  }
}

export function getOpened(
  teamId: number,
  week: number,
  seasons: StoreSeasons,
): Record<string, string> {
  const entry = readAll()[String(teamId)];
  return entry &&
    inSeason(entry.season, seasons) &&
    entry.week === week &&
    entry.topics &&
    typeof entry.topics === "object"
    ? entry.topics
    : {};
}

export function markOpened(
  teamId: number,
  week: number,
  seasons: StoreSeasons,
  topic: string,
  fact: string,
): Record<string, string> {
  const all = readAll();
  const topics = { ...getOpened(teamId, week, seasons), [topic]: fact };
  all[String(teamId)] = { season: seasons.season, week, topics };
  try {
    localStorage.setItem(OPENED_KEY, JSON.stringify(all));
  } catch {}
  return topics;
}
