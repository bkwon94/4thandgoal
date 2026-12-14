/**
 * Tests for the power rankings page of one season at /<season>/rankings/. Each test builds a temp public/ folder of two
 * seasons, where 2027 is the current season, and reads the page of the older season.
 */
import { render, screen, within } from "@testing-library/react";
import { rmSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { stubPhone } from "../../../../test/phone";
import { twoSeasonPublic } from "@/fixtures/two-season-public";
import { clientValues } from "@/generated/client-values";

const built = clientValues.season;
let root = "";

beforeEach(() => {
  stubPhone();
  root = twoSeasonPublic();
  clientValues.season = 2027;
  spyOn(process, "cwd").mockReturnValue(root);
});

afterEach(() => {
  clientValues.season = built;
  rmSync(root, { recursive: true, force: true });
});

describe("generateStaticParams", () => {
  it("lists each season with a rankings file", async () => {
    const { generateStaticParams } = await import("./season-page");
    expect(generateStaticParams()).toEqual([{ season: "2026" }, { season: "2027" }]);
  });
});

describe("SeasonRankingsPage", () => {
  it("shows the last week of the 2026 file after 2027 starts, with links to the 2026 managers pages", async () => {
    const { default: SeasonRankingsPage } = await import("./season-page");
    render(await SeasonRankingsPage({ params: Promise.resolve({ season: "2026" }) }));
    expect(document.body.textContent).toContain("WEEK 6");
    const main = screen.getByRole("main");
    expect(within(main).getAllByRole("listitem")).toHaveLength(11);
    const links = within(main)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href) => href?.includes("/managers/"));
    expect(links.length).toBeGreaterThan(0);
    for (const href of links) expect(href).toMatch(/^\/2026\/managers\//);
  });

  it("titles the page Power Rankings", async () => {
    const { metadata } = await import("./season-page");
    expect(metadata.title).toBe("Power Rankings · Cornerstone Fantasy Football League");
  });
});
