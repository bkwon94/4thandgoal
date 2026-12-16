/**
 * The week 6 and week 8 page JSON of CPC and the three playoff weeks of the 2025 fixture as typed fixtures for the section tests.
 * The tests read the fixed copy of the real published file in apps/site/src/fixtures/sites/, so a change to the JSON shape breaks them.
 * Blurb tests read their text from the fixture, never as a literal, since the pipeline rewrites blurbs.
 */
import json from "../../../../apps/site/src/fixtures/sites/cpc/public/2026/week-06/page.json";
import week8Json from "../../../../apps/site/src/fixtures/sites/cpc/public/2026/week-08/page.json";
import playoff15Json from "../../../../apps/pipeline/tests/fixtures/golden/playoffs-2025/week-15/page.json";
import playoff16Json from "../../../../apps/pipeline/tests/fixtures/golden/playoffs-2025/week-16/page.json";
import playoff17Json from "../../../../apps/pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { weekPageSchema } from "../schema/week";
import type { Blurbs, Pick, TableRow, WeekPage } from "../schema/week-types";

/* A regular week: it has its Matchup of the Week, its text, and its standings. */
type RegularWeek = WeekPage & { pick: Pick; table: TableRow[]; blurbs: Blurbs & { motw: string } };

/* The parse runs at import, so a stale fixture fails at once. */
function regularWeek(raw: unknown): RegularWeek {
  const page = weekPageSchema.parse(raw);
  const { pick, table } = page;
  const motw = page.blurbs.motw;
  if (pick === null || !table || motw === undefined)
    throw new Error("The fixture is not a regular week.");
  return { ...page, pick, table, blurbs: { ...page.blurbs, motw } };
}

export const week6 = regularWeek(json);
/* Week 8 is the week of the acceptance tests of the redesign, such as the recap of The Blue Tent and London Cooking. */
export const week8 = regularWeek(week8Json);

/* The three playoff weeks of the cpc 2025 fixture, as the pipeline writes them: the golden page files of its test. */
export const playoff15 = weekPageSchema.parse(playoff15Json);
export const playoff16 = weekPageSchema.parse(playoff16Json);
export const playoff17 = weekPageSchema.parse(playoff17Json);

/* The first sentence of a blurb, for a test that finds the blurb on the page with a substring match. */
export function firstSentence(text: string | null | undefined): string {
  if (!text) throw new Error("The fixture has no text for this blurb.");
  return text.split(". ")[0];
}
