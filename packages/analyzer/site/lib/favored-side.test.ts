import { describe, expect, it } from "bun:test";
import { analyzeResponse, analyzeResponseThree, analyzeResponseTradeA } from "./fixtures/api";
import type { AnalyzeResponse, Lean } from "./analyze-types";
import { favoredSide } from "./favored-side";

const withLean = (doc: AnalyzeResponse, lean: Lean): AnalyzeResponse => ({ ...doc, lean });

describe("favoredSide", () => {
  it("favors the asker on a yes, so the reveal dips under the side of the asker", () => {
    expect(favoredSide(analyzeResponse)).toBe(4);
    expect(favoredSide(analyzeResponseTradeA)).toBe(10);
  });

  it("favors the other side of a two-side trade on a no", () => {
    expect(favoredSide(withLean(analyzeResponse, "Lean no"))).toBe(12);
    expect(favoredSide(withLean(analyzeResponse, "Pass"))).toBe(12);
  });

  it("favors no side on a Gut call", () => {
    expect(favoredSide(withLean(analyzeResponse, "Gut call"))).toBeNull();
    expect(favoredSide(analyzeResponseThree)).toBeNull();
  });

  it("favors the asker of a three-side trade on a yes, and no one side on a no", () => {
    expect(favoredSide(withLean(analyzeResponseThree, "Lean yes"))).toBe(4);
    expect(favoredSide(withLean(analyzeResponseThree, "Lean no"))).toBeNull();
  });
});
