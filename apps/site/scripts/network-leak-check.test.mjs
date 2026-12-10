/**
 * Tests the caller of the network leak check: the fast check of the site runs the suite once, through the leak check.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";

const site = join(import.meta.dirname, "..");
const fastCheck = JSON.parse(readFileSync(join(site, "package.json"), "utf8")).scripts[
  "check:fast"
];

describe("the caller of the network leak check", () => {
  it("runs the test lane of the fast check through the leak check", () => {
    expect(fastCheck).toContain("test 'node scripts/network-leak-check.mjs'");
  });

  it("runs the suite once, with no second lane of pnpm test:bun", () => {
    expect(fastCheck).not.toContain("pnpm test:bun");
  });
});
