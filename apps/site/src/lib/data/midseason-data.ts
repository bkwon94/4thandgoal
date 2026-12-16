import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { midseasonSchema } from "@cpc/midseason/schema/midseason";
import type { Midseason } from "@cpc/midseason/schema/midseason-types";
import { readPublished } from "./published-file";

const SCHEMA_VERSION = 1;
const FILE = "midseason.json";
const SEASON = /^\d{4}$/;

export function midseasonSeasons(): string[] {
  const root = join(process.cwd(), "public");
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => SEASON.test(name) && existsSync(join(root, name, FILE)))
    .sort();
}

export function loadMidseason(season: string): Midseason | null {
  return readPublished(
    join(process.cwd(), "public", season, FILE),
    SCHEMA_VERSION,
    midseasonSchema,
  );
}
