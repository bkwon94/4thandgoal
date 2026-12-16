import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";

const site = join(import.meta.dirname, "..");
const manifest = JSON.parse(readFileSync(join(site, "package.json"), "utf8"));
const knip = JSON.parse(readFileSync(join(site, "knip.json"), "utf8"));
const siteEntries = knip.workspaces["."].entry;

const routeModules = [
  ...new Set(
    readFileSync(join(site, "scripts", "client-build.mjs"), "utf8")
      .match(/@\/app\/_routes\/[a-z-]+\/[a-z-]+/g)
      .filter((path) => !path.includes("${")),
  ),
];

function sourceFile(modulePath) {
  const base = join("src", modulePath.slice("@/".length));
  return [".ts", ".tsx"].map((ext) => base + ext).find((path) => existsSync(join(site, path)));
}

describe("the knip lane of the fast check", () => {
  it("runs knip in the fast check", () => {
    expect(manifest.scripts["check:fast"]).toContain("knip 'knip --no-progress'");
  });

  it("pins knip at one exact version", () => {
    expect(manifest.devDependencies.knip).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("checks the site and the site side of each package", () => {
    expect(Object.keys(knip.workspaces)).toEqual([".", "../../packages/*/site"]);
  });

  it("reads the generated files of the client build as entry files", () => {
    expect(siteEntries).toContain("src/generated/*.ts");
  });

  it("holds each route module that the client build names as an entry file", () => {
    expect(routeModules.length).toBeGreaterThan(10);
    const missing = routeModules
      .map(sourceFile)
      .filter((path) => !siteEntries.some((glob) => new Bun.Glob(glob).match(path)));
    expect(missing).toEqual([]);
  });

  it("runs one knip pass of the site in 15 seconds or less", () => {
    const start = performance.now();
    spawnSync(join(site, "node_modules", ".bin", "knip"), ["--no-progress"], { cwd: site });
    expect(performance.now() - start).toBeLessThan(15_000);
  }, 30_000);
});
