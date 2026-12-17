import { existsSync } from "node:fs";
import { join } from "node:path";
import { waiverHref } from "../routes";
import { readPublished } from "./published-file";
import { listWeeks, type WeekRef } from "./week-data";
import { waiverBoardSchema } from "@cpc/waiver/schema";
import type { WaiverBoard } from "@cpc/waiver/types";

const SCHEMA_VERSION = 1;

function waiverFile(season: string, week: string): string {
  return join(process.cwd(), "public", season, week, "waiver.json");
}

export function listWaiverWeeks(): WeekRef[] {
  return listWeeks().filter(({ season, week }) => existsSync(waiverFile(season, week)));
}

export function loadWaiver(season: string, week: string): WaiverBoard | null {
  return readPublished(waiverFile(season, week), SCHEMA_VERSION, waiverBoardSchema);
}

export function currentWaiverHref(): string | null {
  const latest = listWaiverWeeks().at(-1);
  return latest ? waiverHref(latest.season, latest.week) : null;
}
