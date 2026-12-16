/**
 * Tests for the season page at /<season>/. One test reads the fixed copy of the cpc data, and the others build a temp
 * public/ folder of two seasons, where 2027 is the current season.
 */
import { render, screen, within } from "@testing-library/react";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { stubPhone } from "../../../../test/phone";
import { readFixtureSite } from "@/fixtures/sites";
import { twoSeasonPublic } from "@/fixtures/two-season-public";
import { clientValues } from "@/generated/client-values";
import weekSim from "@cpc/sim/fixtures/week-sim.json";

beforeEach(stubPhone);

/* The name and the href of each link of the main region of the page, in order. */
async function linksOfSeason(season: string) {
  const { default: SeasonPage } = await import("./page");
  render(await SeasonPage({ params: Promise.resolve({ season }) }));
  return within(screen.getByRole("main"))
    .getAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);
}

/* The label of each part of a season page, from the names of its links. */
const names = (links: (string | null)[][]) => links.map(([name]) => name);

describe("the season page of cpc", () => {
  beforeEach(() => readFixtureSite("cpc"));

  it("has the heading 2026 season, and links each week and each page of the season that has its file", async () => {
    const links = await linksOfSeason("2026");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("2026 season");
    expect(links.map(([, href]) => href)).toEqual([
      "/2026/rankings/",
      "/2026/managers/",
      "/2026/midseason/",
      "/2026/week-08/",
      "/2026/week-07/",
      "/2026/week-06/",
    ]);
    // The fixed copy holds no week sim file, so the season has no page of The Race.
    expect(names(links).some((name) => name?.includes("The Race"))).toBe(false);
  });

  it("titles the page with the season", async () => {
    const { generateMetadata } = await import("./page");
    const metadata = await generateMetadata({ params: Promise.resolve({ season: "2026" }) });
    expect(metadata.title).toBe("2026 season · Cornerstone Fantasy Football League");
  });
});

describe("the season page of two seasons", () => {
  const built = clientValues.season;
  const builtSimPage = clientValues.simPage;
  let root = "";

  beforeEach(() => {
    root = twoSeasonPublic();
    clientValues.season = 2027;
    spyOn(process, "cwd").mockReturnValue(root);
  });

  afterEach(() => {
    clientValues.season = built;
    clientValues.simPage = builtSimPage;
    rmSync(root, { recursive: true, force: true });
  });

  it("builds one page for each season with a published week", async () => {
    const { generateStaticParams } = await import("./page");
    expect(generateStaticParams()).toEqual([{ season: "2026" }, { season: "2027" }]);
  });

  it("lists no midseason report and no Race for a season with no file of them", async () => {
    const links = await linksOfSeason("2027");
    expect(links.map(([, href]) => href)).toEqual([
      "/2027/rankings/",
      "/2027/managers/",
      "/2027/week-06/",
    ]);
  });

  it("lists The Race of a season with a week sim file", async () => {
    clientValues.simPage = true;
    writeFileSync(join(root, "public", "2026", "week-06", "sim.json"), JSON.stringify(weekSim));
    const links = await linksOfSeason("2026");
    expect(links.map(([, href]) => href)).toContain("/2026/sim/");
    expect(links.map(([, href]) => href)).not.toContain("/2027/sim/");
  });

  it("lists no Race with the flag page of [values.sim] off", async () => {
    clientValues.simPage = false;
    writeFileSync(join(root, "public", "2026", "week-06", "sim.json"), JSON.stringify(weekSim));
    const links = await linksOfSeason("2026");
    expect(links.map(([, href]) => href)).not.toContain("/2026/sim/");
  });

  it("names the season of the page in the week item of the menu", async () => {
    await linksOfSeason("2026");
    const shell = screen.getByRole("banner");
    expect(within(shell).getAllByRole("link", { name: "2026 · Week 6" }).length).toBeGreaterThan(0);
  });
});
