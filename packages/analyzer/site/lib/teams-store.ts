import { type ApiTarget, fetchTeams, type Team } from "./api";

const KEY_PREFIX = "cpc.teams.";

const MAX_AGE_MS = 5 * 60 * 1000;

type StoredTeams = { storedAt: number; teams: Team[] };

function storageKey(target: ApiTarget): string {
  return `${KEY_PREFIX}${target.season}`;
}

export function readStoredTeams(target: ApiTarget): Team[] | null {
  try {
    const raw = sessionStorage.getItem(storageKey(target));
    if (!raw) return null;
    const entry = JSON.parse(raw) as StoredTeams;
    if (typeof entry?.storedAt !== "number" || !Array.isArray(entry.teams)) return null;
    if (Date.now() - entry.storedAt > MAX_AGE_MS) return null;
    return entry.teams;
  } catch {
    return null;
  }
}

export function storeTeams(target: ApiTarget, teams: Team[]): void {
  try {
    const entry: StoredTeams = { storedAt: Date.now(), teams };
    sessionStorage.setItem(storageKey(target), JSON.stringify(entry));
  } catch {}
}

export function clearStoredTeams(target: ApiTarget): void {
  try {
    sessionStorage.removeItem(storageKey(target));
  } catch {}
}

export async function fetchAndStoreTeams(target: ApiTarget, passphrase: string): Promise<Team[]> {
  const teams = await fetchTeams(target, passphrase);
  storeTeams(target, teams);
  return teams;
}
