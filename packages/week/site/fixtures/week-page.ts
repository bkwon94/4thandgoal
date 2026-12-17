import json from "../../../../apps/site/src/fixtures/sites/cpc/public/2026/week-06/page.json";
import week8Json from "../../../../apps/site/src/fixtures/sites/cpc/public/2026/week-08/page.json";
import playoff15Json from "../../../../apps/pipeline/tests/fixtures/golden/playoffs-2025/week-15/page.json";
import playoff16Json from "../../../../apps/pipeline/tests/fixtures/golden/playoffs-2025/week-16/page.json";
import playoff17Json from "../../../../apps/pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { weekPageSchema } from "../schema/week";
import type { Blurbs, Pick, TableRow, WeekPage } from "../schema/week-types";

type RegularWeek = WeekPage & { pick: Pick; table: TableRow[]; blurbs: Blurbs & { motw: string } };

function regularWeek(raw: unknown): RegularWeek {
  const page = weekPageSchema.parse(raw);
  const { pick, table } = page;
  const motw = page.blurbs.motw;
  if (pick === null || !table || motw === undefined)
    throw new Error("The fixture is not a regular week.");
  return { ...page, pick, table, blurbs: { ...page.blurbs, motw } };
}

export const week6 = regularWeek(json);
export const week8 = regularWeek(week8Json);

export const playoff15 = weekPageSchema.parse(playoff15Json);
export const playoff16 = weekPageSchema.parse(playoff16Json);
export const playoff17 = weekPageSchema.parse(playoff17Json);

export function firstSentence(text: string | null | undefined): string {
  if (!text) throw new Error("The fixture has no text for this blurb.");
  return text.split(". ")[0];
}
