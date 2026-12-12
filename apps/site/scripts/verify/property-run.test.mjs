/** Tests of the option parse, the help, and the env of the launch of the command property-run of the CLI verify. */
import { afterAll, describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { main, parseCommand } from "./cli.mjs";
import { MODEL_KEYS, propertyNames, propertyOptions, withoutModelKeys } from "./property-run.mjs";

const homes = [];
afterAll(() => {
  for (const home of homes) rmSync(home, { recursive: true, force: true });
});

async function cli(argv) {
  const home = mkdtempSync(join(tmpdir(), "verify-property-"));
  homes.push(home);
  const lines = [];
  const code = await main(argv, { home, cwd: home, write: (line) => lines.push(line) });
  return { code, lines, last: lines.at(-1) };
}

describe("the option parse of property-run", () => {
  it("reads each option of a run", () => {
    const { flags } = parseCommand([
      "property-run",
      "--out",
      "runs/grade",
      "--time",
      "90s",
      "--client",
      "norcal",
      "--start",
      "/analyze/",
      "--width",
      "390",
      "--height",
      "660",
      "--build-now",
      "2026-11-21T09:55:00-05:00",
      "--grade",
    ]);
    expect(propertyOptions(flags)).toEqual({
      time: "90s",
      client: "norcal",
      start: "/analyze/",
      width: 390,
      height: 660,
      buildNow: "2026-11-21T09:55:00-05:00",
      grade: true,
    });
  });

  it("gives the defaults 3m, cpc, /, 1024, 768, and no grade", () => {
    const { flags } = parseCommand(["property-run", "--out", "runs/one"]);
    expect(propertyOptions(flags)).toEqual({
      time: "3m",
      client: "cpc",
      start: "/",
      width: 1024,
      height: 768,
      buildNow: null,
      grade: false,
    });
  });

  it("stops a time with no unit, a route with no slash, and a size that is no whole count", () => {
    expect(() => propertyOptions({ time: "3" })).toThrow(
      '--time takes a count with s, m, h, or d, such as 3m, not "3"',
    );
    expect(() => propertyOptions({ start: "analyze" })).toThrow(
      '--start takes a route that starts with /, not "analyze"',
    );
    expect(() => propertyOptions({ width: "wide" })).toThrow(
      '--width takes a whole count of pixels, not "wide"',
    );
  });
});

describe("the main of property-run", () => {
  it("exits 2 with no --out, and names the flag", async () => {
    const run = await cli(["property-run", "--time", "1m"]);
    expect(run.code).toBe(2);
    expect(run.lines).toContain("fail: property-run needs --out");
  });

  it("exits 2 on a bad option before any launch", async () => {
    const run = await cli(["property-run", "--out", "runs/one", "--time", "soon"]);
    expect(run.code).toBe(2);
    expect(run.last).toStartWith("fail: --time takes");
  });

  it("answers --help with the usage and one real example", async () => {
    const run = await cli(["property-run", "--help"]);
    expect(run.code).toBe(0);
    expect(run.lines[0]).toStartWith("Usage: bin/verify property-run --out <folder>");
    expect(run.lines).toContain(
      "Example: bin/verify property-run --out /tmp/property/run-1 --time 3m --width 390 --height 660",
    );
    expect(run.last).toBe("ok: help of bin/verify property-run");
  });
});

describe("the property names of the spec", () => {
  it("names the four default properties, the six text properties, the four layout properties, and the six state properties of properties/spec.ts", () => {
    expect(propertyNames()).toEqual([
      "noConsoleErrors",
      "noHttpErrorCodes",
      "noUncaughtExceptions",
      "noUnhandledPromiseRejections",
      "noBlankValueText",
      "noRivalOrInternalNameText",
      "noNegativeRecordOrPercentOutOfRange",
      "oneHeadingOnEachPageButHome",
      "weekPageTitleMatchesItsUrl",
      "noRawErrorText",
      "noOverlappingText",
      "noSidewaysScroll",
      "noBrokenImage",
      "noCoveredButton",
      "busyPartLeavesItsBusyStateWithin30Seconds",
      "sheetClosesAfterAClickOnItsCloseControl",
      "eachPageShowsTheKeptTeam",
      "reloadKeepsTheUrlAndTheTeam",
      "atMostOneDialogIsOpen",
      "backAfterALinkReturnsToTheUrlBefore",
    ]);
  });
});

describe("the env of the launch", () => {
  it("holds neither model key when the shell holds both", () => {
    const shell = { PATH: "/usr/bin", ANTHROPIC_API_KEY: "a-value", TYPESAFE_API_KEY: "t-value" };
    const env = withoutModelKeys(shell);
    expect(MODEL_KEYS).toEqual(["ANTHROPIC_API_KEY", "TYPESAFE_API_KEY"]);
    for (const key of MODEL_KEYS) expect(key in env).toBe(false);
    expect(env.PATH).toBe("/usr/bin");
  });
});
