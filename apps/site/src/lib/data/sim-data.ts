import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { simSchema, weekSimSchema } from "@cpc/sim/schema/sim";
import type { Sim, WeekSim } from "@cpc/sim/schema/sim-types";
import { readPublished } from "./published-file";

const SIM_SCHEMA_VERSION = 1;
const WEEK_SIM_SCHEMA_VERSION = 1;
const FILE = "sim.json";
const SEASON = /^\d{4}$/;
const WEEK = /^week-\d{2}$/;

const publicDir = () => join(process.cwd(), "public");

export function loadSim(season: string): Sim | null {
  return readPublished(join(publicDir(), season, FILE), SIM_SCHEMA_VERSION, simSchema);
}

function simWeeks(season: string): string[] {
  const dir = join(publicDir(), season);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => WEEK.test(name) && existsSync(join(dir, name, FILE)))
    .sort();
}

export function weekSimSeasons(): string[] {
  if (!existsSync(publicDir())) return [];
  return readdirSync(publicDir())
    .filter((name) => SEASON.test(name) && simWeeks(name).length > 0)
    .sort();
}

export function latestWeekSim(season: string): WeekSim | null {
  const week = simWeeks(season).at(-1);
  return week === undefined
    ? null
    : readPublished(join(publicDir(), season, week, FILE), WEEK_SIM_SCHEMA_VERSION, weekSimSchema);
}

export function loadWeekSim(season: string, week: string): WeekSim | null {
  return readPublished(
    join(publicDir(), season, week, FILE),
    WEEK_SIM_SCHEMA_VERSION,
    weekSimSchema,
  );
}
