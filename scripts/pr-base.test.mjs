import { describe, expect, it } from "bun:test";
import { baseOffense } from "./pr-base.mjs";

describe("the rule on the base of a PR", () => {
  it("passes a PR to main", () => {
    expect(baseOffense({ base: { ref: "main" } })).toBeNull();
  });

  it("fails a PR stacked on the branch of its parent, and names the branch and the fix", () => {
    const offense = baseOffense({ base: { ref: "probe-feature-pr-2" } });
    expect(offense).toStartWith("The PR targets probe-feature-pr-2, not main");
    expect(offense).toContain("-f base=main");
  });
});
