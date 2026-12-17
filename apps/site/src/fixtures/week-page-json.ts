import { readFileSync } from "node:fs";
import { fixturePublished } from "./sites";

const WEEK_6 = fixturePublished("cpc", "2026", "week-06", "page.json");

export function weekPageJson(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ ...JSON.parse(readFileSync(WEEK_6, "utf8")), ...overrides });
}
