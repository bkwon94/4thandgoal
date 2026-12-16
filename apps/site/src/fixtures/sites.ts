import { join } from "node:path";
import { spyOn } from "bun:test";

export type FixtureClient = "cpc" | "norcal";

const SITES = join(__dirname, "sites");

export function fixtureSite(slug: FixtureClient): string {
  return join(SITES, slug);
}

export function fixturePublished(slug: FixtureClient, ...path: string[]): string {
  return join(SITES, slug, "public", ...path);
}

export function readFixtureSite(slug: FixtureClient = "cpc"): void {
  spyOn(process, "cwd").mockReturnValue(fixtureSite(slug));
}
