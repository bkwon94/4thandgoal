/**
 * Checks the pin of ui-sdk: both packages sit at one exact version, the lock file holds no other ui-sdk version, and the
 * global stylesheet imports the ui-sdk layer file of the core package (AT-5, AT-6 of ui-sdk-everywhere).
 */
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* pnpm runs the site tests from apps/site, so the repo root is two folders up. */
const ROOT_DIR = join(process.cwd(), "..", "..");
const read = (path: string) => readFileSync(join(ROOT_DIR, path), "utf8");

/* The one version of ui-sdk. A patch of a beta can change behavior, so each bump names an exact version. */
const UI_SDK = "0.1.0-beta.24";

describe("the pin of ui-sdk", () => {
  it("pins @ui-sdk/react and @ui-sdk/core at the exact version, with no caret", () => {
    const { dependencies } = JSON.parse(read("packages/design/site/package.json"));
    expect(dependencies["@ui-sdk/react"]).toBe(UI_SDK);
    expect(dependencies["@ui-sdk/core"]).toBe(UI_SDK);
  });

  it("holds no other ui-sdk version in the lock file", () => {
    const versions = new Set(
      [...read("pnpm-lock.yaml").matchAll(/@ui-sdk\/(?:react|core)@([0-9][^():'\s]*)/g)].map(
        (m) => m[1],
      ),
    );
    expect([...versions]).toEqual([UI_SDK]);
  });
});

describe("the global stylesheet", () => {
  const css = read("apps/site/src/app/globals.css");

  it("imports the layer file of @ui-sdk/core before Tailwind", () => {
    const layer = css.indexOf('@import "@ui-sdk/core/layer.css";');
    expect(layer).toBeGreaterThan(-1);
    expect(layer).toBeLessThan(css.indexOf('@import "tailwindcss";'));
  });

  it("has no bare ui-sdk layer line", () => {
    expect(css).not.toMatch(/^@layer ui-sdk;/m);
  });
});
