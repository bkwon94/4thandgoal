import { inSeason, type StoreSeasons } from "@cpc/league/stored-season";
import type { ThreadItem } from "./ask-thread";
import { personalResultSchema } from "./personal-stream";
import { tradeAnswerSchema } from "./trade-api";

export const THREAD_KEY = "cpc.thread";

export type ThreadEntry =
  | Extract<ThreadItem, { kind: "topic" | "miss" | "cap" | "note" | "trade" | "site" }>
  | (Extract<ThreadItem, { kind: "free" }> & {
      result: NonNullable<Extract<ThreadItem, { kind: "free" }>["result"]>;
    })
  | (Extract<ThreadItem, { kind: "personal" }> & {
      result: NonNullable<Extract<ThreadItem, { kind: "personal" }>["result"]>;
    });

const KEPT = new Set(["topic", "miss", "cap", "note", "site"]);

function kept(item: ThreadItem): item is ThreadEntry {
  if (item.kind === "trade") return tradeAnswerSchema.safeParse(item.answer).success;
  if (item.kind === "free") return item.result !== null;
  if (item.kind === "personal") return personalResultSchema.safeParse(item.result).success;
  return KEPT.has(item.kind);
}

type Threads = Record<string, { season?: number; week: number; entries: ThreadEntry[] }>;

function readAll(): Threads {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(THREAD_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Threads)
      : {};
  } catch {
    return {};
  }
}

function writeAll(all: Threads): void {
  try {
    localStorage.setItem(THREAD_KEY, JSON.stringify(all));
  } catch {}
}

export function getThread(teamId: number, week: number, seasons: StoreSeasons): ThreadEntry[] {
  const entry = readAll()[String(teamId)];
  if (!entry || !inSeason(entry.season, seasons) || entry.week !== week) return [];
  if (!Array.isArray(entry.entries)) return [];
  return entry.entries.filter((item) => item && typeof item === "object" && kept(item));
}

export function saveThread(
  teamId: number,
  week: number,
  seasons: StoreSeasons,
  items: ThreadItem[],
): void {
  const entries = items.filter(kept);
  writeAll({ ...readAll(), [String(teamId)]: { season: seasons.season, week, entries } });
}

export function clearThread(teamId: number, week: number, seasons: StoreSeasons): void {
  writeAll({ ...readAll(), [String(teamId)]: { season: seasons.season, week, entries: [] } });
}
