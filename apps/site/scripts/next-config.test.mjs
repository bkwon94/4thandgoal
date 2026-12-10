/**
 * Tests of the type check of a Next build.
 * A build skips its type check only when SKIP_BUILD_TYPES says so, so a deploy build always runs it.
 */
import { beforeEach, describe, expect, it } from "bun:test";
import { resetModules } from "../test/reset-modules.ts";
import { stubEnv } from "../test/stubs.ts";

async function skipsTypes(value) {
  stubEnv("SKIP_BUILD_TYPES", value);
  const { default: config } = await import("../next.config.ts");
  return config.typescript?.ignoreBuildErrors;
}

describe("the type check of a Next build", () => {
  beforeEach(() => resetModules());

  it("runs with no SKIP_BUILD_TYPES", async () => {
    expect(await skipsTypes(undefined)).toBe(false);
  });

  it("runs with an empty SKIP_BUILD_TYPES", async () => {
    expect(await skipsTypes("")).toBe(false);
  });

  it("is off with SKIP_BUILD_TYPES=1", async () => {
    expect(await skipsTypes("1")).toBe(true);
  });
});
