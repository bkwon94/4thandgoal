/**
 * The test of the three parts of the Roster grade: the tunables, the schema, and the Grade dial.
 * It reads a managers file that still holds the old trade_value part, as a published file does until the next weekly build.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import json from "@cpc/managers/fixtures/managers.json";
import { GradeDial } from "@cpc/managers/page/grade-dial";
import { managersFileSchema } from "@cpc/managers/schema/managers";

afterEach(cleanup);

/* The tunables file of the pipeline. The test sits in the app layer, because a package test reads no file (ADR 0012). */
const TUNABLES = join(__dirname, "../../../packages/managers/python/src/managers/tunables.py");

/* The weights of GRADE_WEIGHTS as the Python file writes them: each `"key": number` line inside the dict. */
function pipelineWeights(): Record<string, number> {
  const source = readFileSync(TUNABLES, "utf8");
  const block = source.match(/^GRADE_WEIGHTS = \{([\s\S]*?)^\}/m);
  if (!block) throw new Error("GRADE_WEIGHTS is not in tunables.py");
  const pairs = [...block[1].matchAll(/^\s*"(\w+)":\s*(\d+),/gm)];
  return Object.fromEntries(pairs.map(([, key, value]) => [key, Number(value)]));
}

/* The old file: its grade parts hold four keys, so the schema must drop trade_value as it reads the file. */
const OLD_KEYS = (json.managers[0].grade?.parts ?? []).map((part) => part.key);
const file = managersFileSchema.parse(json);

describe("The Roster grade has three parts", () => {
  it("weighs projection 50, production 33, and depth 17 in the pipeline", () => {
    expect(pipelineWeights()).toEqual({ projection: 50, production: 33, depth: 17 });
  });

  it("reads an old managers file that holds trade_value, and drops that part", () => {
    expect(OLD_KEYS).toContain("trade_value");
    for (const manager of file.managers) {
      expect(manager.grade?.parts.map((part) => part.key)).toEqual([
        "projection",
        "production",
        "depth",
      ]);
    }
  });

  it("draws three arcs of one row, with no Trade Value and no hole in the grid", () => {
    const parts = file.managers[0].grade!.parts;
    for (const size of ["large", "small"] as const) {
      render(<GradeDial parts={parts} teams={12} size={size} />);
      const dial = screen.getByRole("list", { name: "Grade Dial" });
      const names = within(dial)
        .getAllByRole("img")
        .map((arc) => arc.getAttribute("aria-label"));
      expect(names).toHaveLength(3);
      expect(names.join(" ")).not.toContain("Trade Value");
      expect(names.map((name) => name?.match(/(\d+)% of the grade/)?.[1])).toEqual([
        "50",
        "33",
        "17",
      ]);
      expect(dial.className).toContain("grid-cols-3");
      cleanup();
    }
  });
});
