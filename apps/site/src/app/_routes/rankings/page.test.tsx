import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { stubPhone } from "../../../../test/phone";
import { fixturePublished } from "@/fixtures/sites";
import { weekPageJson } from "@/fixtures/week-page-json";
import fixture from "@cpc/rankings/fixtures/rankings.json";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

beforeEach(stubPhone);

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

async function pageOver(rankings?: unknown) {
  const root = mkdtempSync(join(tmpdir(), "rankings-page-"));
  roots.push(root);
  mkdirSync(join(root, "public", "2026", "week-06"), { recursive: true });
  writeFileSync(
    join(root, "public", "2026", "week-06", "page.json"),
    weekPageJson({ avatars: { "3": "avatars/3.jpg" } }),
  );
  if (rankings !== undefined) {
    writeFileSync(join(root, "public", "2026", "rankings.json"), JSON.stringify(rankings));
  }
  spyOn(process, "cwd").mockReturnValue(root);
  return (await import("./page")).default;
}

describe("RankingsPage", () => {
  it("shows the empty state when the file is missing", async () => {
    const RankingsPage = await pageOver();
    render(<RankingsPage />);
    expect(screen.getByRole("heading", { level: 2, name: "Power Rankings" })).toBeTruthy();
    expect(screen.getByText("No power rankings are published yet.")).toBeTruthy();
    expect(within(screen.getByRole("main")).queryAllByRole("listitem")).toHaveLength(0);
  });

  it("shows the Ladder of the last week of the file with the avatars of the latest week page", async () => {
    const RankingsPage = await pageOver(fixture);
    render(<RankingsPage />);
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { level: 1 }).textContent).toBe("London Cooking");
    const cards = within(main).getAllByRole("listitem");
    expect(cards).toHaveLength(11);
    expect(cards[0].querySelector("img")?.getAttribute("src")).toBe("/2026/week-06/avatars/3.jpg");
  });

  it("drops the week line under the top band, because the hero names the week", async () => {
    const RankingsPage = await pageOver(fixture);
    render(<RankingsPage />);
    expect(document.body.textContent?.match(/WEEK 6/g)).toHaveLength(1);
  });

  it("moves the hero week with the chosen chip", async () => {
    const RankingsPage = await pageOver(fixture);
    render(<RankingsPage />);
    const page = document.body;
    const chip = (week: number) =>
      within(screen.getByRole("tablist", { name: "Week" })).getByRole("tab", {
        name: `Week ${week}`,
      });
    expect(page.textContent).toContain("WEEK 6");
    fireEvent.click(chip(1));
    expect(page.textContent).toContain("WEEK 1");
    expect(page.textContent).not.toContain("WEEK 6");
  });

  it("shows All You Need Is Love at 11-5, up 4, in the hero of CPC week 8", async () => {
    const cpc = JSON.parse(readFileSync(fixturePublished("cpc", "2026", "rankings.json"), "utf8"));
    const RankingsPage = await pageOver(cpc);
    render(<RankingsPage />);
    const hero = within(screen.getByRole("region", { name: "Rank 1" }));
    expect(hero.getByText("WEEK 8 // POWER RANKINGS")).toBeTruthy();
    expect(hero.getByRole("heading", { level: 1 }).textContent).toBe("All You Need Is Love");
    expect(hero.getByText("11-5")).toBeTruthy();
    expect(hero.getByText("Up").parentElement?.textContent).toBe("Up4");
    for (const label of ["Playoff", "Bye", "Seed"]) expect(hero.getByText(label)).toBeTruthy();
  });

  it("shows The Blue Tent of CPC week 8 closed at 05 large, with 9-7, up 3, the odds bar, and Playoff 75%", async () => {
    const RankingsPage = await pageOver(cpcRankings());
    render(<RankingsPage />);
    const head = blueTent();
    const card = head.closest("li")!;
    const rank = within(head).getByText("05");
    expect(rank.closest("[data-rank-panel]")).toBeTruthy();
    expect(
      rank.compareDocumentPosition(within(head).getByText("The Blue Tent")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(head).getByText("9-7")).toBeTruthy();
    expect(within(head).getByText("Up").parentElement?.textContent).toBe("Up3");
    expect((card.querySelector("[data-odds-bar]") as HTMLElement).style.width).toBe("75%");
    expect(within(head).getByText(/^Playoff/).textContent).toBe("Playoff 75%");
    expect(head.getAttribute("aria-expanded")).toBe("false");
    expect(
      document.getElementById(head.getAttribute("aria-controls")!)!.getAttribute("hidden"),
    ).toBe("until-found");
  });

  it("opens The Blue Tent of CPC week 8 to the overview, the seven chips, and then the blurb", async () => {
    const cpc = cpcRankings();
    const RankingsPage = await pageOver(cpc);
    render(<RankingsPage />);
    const head = blueTent();
    fireEvent.click(head);
    expect(head.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById(head.getAttribute("aria-controls")!)!;
    expect(panel.hasAttribute("hidden")).toBe(false);
    const chips = within(panel).getAllByRole("listitem");
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "Stand 6",
      "Form 6",
      "Sched 8",
      "Pts 7",
      "Move Up3",
      "Bye 22%",
      "Seed 5",
    ]);
    expect(chips[4].querySelector("svg")?.dataset.arrow).toBe("up");
    expect(panel.querySelector("p")?.textContent).toBe("Rank 5 · 9-7 · Up3");
    const row = cpc.weeks
      .at(-1)
      .rows.find((each: { name: string }) => each.name === "The Blue Tent");
    const blurb = within(panel).getByText(
      row.blurb.map((sentence: { text: string }) => sentence.text).join(" "),
    );
    expect(chips[6].compareDocumentPosition(blurb) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

function cpcRankings() {
  return JSON.parse(readFileSync(fixturePublished("cpc", "2026", "rankings.json"), "utf8"));
}

function blueTent() {
  return within(screen.getByRole("main")).getByRole("button", { name: /The Blue Tent/ });
}

describe("RankingsPage shows no week chip and shows the menu button (AT-49)", () => {
  it("shows no week chip, the menu button, and no dock", async () => {
    const RankingsPage = await pageOver(fixture);
    render(<RankingsPage />);
    expect(screen.queryByRole("navigation", { name: "Bottom menu", hidden: true })).toBeNull();
    expect(screen.queryByText(/^WK \d\d$/, { selector: "summary" })).toBeNull();
    expect(screen.getByRole("button", { name: "Open the menu" })).toBeTruthy();
  });
});
