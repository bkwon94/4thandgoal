import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";

const ROOT = join(process.cwd(), "..", "..");
const GLOBALS = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const source = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("globals.css and the code that shares its values", () => {
  it("pulses the card skeleton for the beat of the cards in REVEAL", () => {
    const cards = source("packages/analyzer/site/form/analyze-result.tsx").match(
      /const REVEAL = \{[^}]*\bcards: (\d+)/,
    )?.[1];
    expect(GLOBALS.match(/--pulse-dur:\s*(\d+)ms;/)?.[1]).toBe(cards);
  });

  it("sets --breakpoint-tablet to the width of the TABLET query", () => {
    const tablet = source("packages/sim/site/page/parts.tsx").match(
      /const TABLET = "\(min-width: ([^)]+)\)"/,
    )?.[1];
    expect(GLOBALS.match(/--breakpoint-tablet:\s*([^;]+);/)?.[1]).toBe(tablet);
  });
});
