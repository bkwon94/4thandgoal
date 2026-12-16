import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";
import { GRADE_WEIGHTS } from "@cpc/managers/page/grade-weights";

const TUNABLES = join(__dirname, "../../../packages/managers/python/src/managers/tunables.py");

function pipelineWeights(): Record<string, number> {
  const source = readFileSync(TUNABLES, "utf8");
  const block = source.match(/^GRADE_WEIGHTS = \{([\s\S]*?)^\}/m);
  if (!block) throw new Error("GRADE_WEIGHTS is not in tunables.py");
  const pairs = [...block[1].matchAll(/^\s*"(\w+)":\s*(\d+),/gm)];
  return Object.fromEntries(pairs.map(([, key, value]) => [key, Number(value)]));
}

describe("GRADE_WEIGHTS", () => {
  it("equals GRADE_WEIGHTS of the pipeline", () => {
    expect(GRADE_WEIGHTS).toEqual(pipelineWeights());
  });
});
