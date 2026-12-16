/**
 * Tests for the Power Rankings part of the home page, built from a temp public/ folder with the real rankings fixture.
 * The playoff page is the golden week 15 page that the pipeline writes, set in the season of the client.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { weekPageJson } from "@/fixtures/week-page-json";
import { clientValues } from "@/generated/client-values";
import { rankings } from "@cpc/rankings/fixtures/rankings";
import week15 from "../../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-15/page.json";
import { homeSection } from "./home";

const SEASON = String(clientValues.season);

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/* A temp public/ folder of the season of the client with the rankings file and a regular week 6, and week 15 when asked. */
function publicWith({ playoffs }: { playoffs: boolean }) {
  const root = mkdtempSync(join(tmpdir(), "rankings-home-"));
  roots.push(root);
  const week = (folder: string) => {
    mkdirSync(join(root, "public", SEASON, folder), { recursive: true });
    return join(root, "public", SEASON, folder, "page.json");
  };
  mkdirSync(join(root, "public", SEASON), { recursive: true });
  writeFileSync(
    join(root, "public", SEASON, "rankings.json"),
    JSON.stringify({ ...rankings, season: Number(SEASON) }),
  );
  writeFileSync(week("week-06"), weekPageJson({ season: Number(SEASON) }));
  if (playoffs)
    writeFileSync(week("week-15"), JSON.stringify({ ...week15, season: Number(SEASON) }));
  spyOn(process, "cwd").mockReturnValue(root);
}

function renderPart() {
  const [section] = homeSection();
  return render(<>{section.part}</>);
}

describe("the Power Rankings part of the home page", () => {
  it("shows the playoff odds and the note while the regular season runs", () => {
    publicWith({ playoffs: false });
    const { container } = renderPart();
    expect(container.textContent).toContain("Playoff odds");
    expect(container.querySelector("ol")!.textContent).toContain("%");
  });

  it("shows no odds and no note once the newest week is a playoff week", () => {
    publicWith({ playoffs: true });
    const { container } = renderPart();
    expect(container.textContent).not.toContain("Playoff odds");
    expect(container.querySelector("ol")!.textContent).not.toMatch(/%|\bIn\b|\bOut\b/);
    expect(container.querySelectorAll("ol > li")).toHaveLength(3);
  });
});
