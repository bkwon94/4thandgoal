/**
 * Tests for the Ladder of the power rankings: the hero for rank 1, the week chips, the cards, and the note on the parts.
 * They render the fixture and read what a reader sees and taps, not the class names.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { rankings } from "../fixtures/rankings";
import { Movement, PowerRankings } from "./power-rankings";

const lastWeek = rankings.weeks.at(-1)!;
const firstWeek = rankings.weeks[0];

/* One avatar per team of the fixture, in the shape of the avatars of a week page. */
const avatars = Object.fromEntries(
  rankings.weeks[0].rows.map((row) => [String(row.roster_id), `avatars/${row.roster_id}.jpg`]),
);

afterEach(() => {
  cleanup();
  // A test that sets the hash must not leak it into the next test.
  window.history.replaceState(null, "", "/");
});

function hero() {
  return within(screen.getByRole("region", { name: "Rank 1" }));
}

function chip(week: number) {
  return within(screen.getByRole("tablist", { name: "Week" })).getByRole("tab", {
    name: `Week ${week}`,
  });
}

/* The cards of the ladder, in their order on the page. */
function cards() {
  return within(screen.getByRole("list")).getAllByRole("listitem");
}

/* The head of a card is its button, and its name holds the team name. */
function cardButton(name: string) {
  return screen.getByRole("button", { name: new RegExp(name) });
}

function panelOf(button: HTMLElement) {
  return document.getElementById(button.getAttribute("aria-controls") ?? "")!;
}

/* The text of each hero slot, in the order of the markup. */
function slots() {
  const region = screen.getByRole("region", { name: "Rank 1" });
  return [...region.querySelectorAll("[data-hero-slot]")].map((slot) => [
    slot.getAttribute("data-hero-slot"),
    slot.textContent,
  ]);
}

describe("The hero", () => {
  it("fills the slots: the week, the team at rank 1, its record and movement, then the three tiles", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    // London Cooking is first in week 6 at 9-3, up 4, with odds of 97, 64, and the 2 seed.
    expect(slots()).toEqual([
      ["eyebrow", "WEEK 6 // POWER RANKINGS"],
      ["title", "London Cooking"],
      ["meta", "9-3 · Up4"],
      ["stats", "Playoff97%Bye64%Seed2"],
    ]);
    expect(hero().getByText("Up").parentElement?.querySelector("svg")?.dataset.arrow).toBe("up");
    expect(hero().getByText("Playoff").nextElementSibling?.textContent).toBe("97%");
    expect(hero().getByText("Bye").nextElementSibling?.textContent).toBe("64%");
    expect(hero().getByText("Seed").nextElementSibling?.textContent).toBe("2");
  });

  it("names the team at rank 1 in the level one heading", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    expect(hero().getByRole("heading", { level: 1 }).textContent).toBe("London Cooking");
  });

  it("shows the blurb of rank 1 as a paragraph directly under the hero, outside its frame", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    const text = lastWeek.rows[0].blurb.map((sentence) => sentence.text).join(" ");
    expect(hero().queryByText(text)).toBeNull();
    const top = screen.getByRole("region", { name: "Rank 1" });
    expect(top.nextElementSibling?.tagName).toBe("P");
    expect(top.nextElementSibling?.textContent).toBe(text);
  });

  it("follows the chosen week, with a dash in each tile for a week with no odds", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    fireEvent.click(chip(firstWeek.week));
    // Lil Fridge is first in week 1, before the odds engine ran.
    expect(hero().getByRole("heading", { level: 1 }).textContent).toBe("Lil Fridge");
    expect(slots()[0]).toEqual(["eyebrow", "WEEK 1 // POWER RANKINGS"]);
    expect(hero().getByText("No last week")).toBeTruthy();
    for (const label of ["Playoff", "Bye", "Seed"]) {
      expect(hero().getByText(label).nextElementSibling?.textContent).toMatch(/^–No (odds|seed)$/);
    }
  });

  it("keeps the static grid, the glow, and the brackets in the hero, and draws no scene on the page (AT-35, AT-44)", () => {
    const { container } = render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    const hero = screen.getByRole("region", { name: "Rank 1" });
    expect(container.querySelectorAll("canvas[data-hero-scene]")).toHaveLength(0);
    // The static hero: the texture layer holds the grid and the glow, and the four brackets sit in the corners.
    expect(hero.querySelectorAll("[data-hero-art='texture']")).toHaveLength(1);
    expect(hero.querySelectorAll("[data-hero-art='bracket']")).toHaveLength(4);
  });
});

describe("The ladder", () => {
  it("shows one card for each team after rank 1, in rank order", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    expect(cards()).toHaveLength(11);
    expect(cards().map((card) => card.textContent)).toEqual(
      lastWeek.rows.slice(1).map((row) => expect.stringContaining(row.name)),
    );
  });

  it("shows the rank large in its panel, the avatar, the name, the record with the movement, and the playoff chip with a bar", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    // Bo Girds is third at 8-4, with no change, and playoff odds of 89.
    const card = cards()[1];
    const head = within(card.querySelector("button")!);
    expect(head.getByText("03").closest("[data-rank-panel]")).toBeTruthy();
    expect(card.querySelector("img")?.getAttribute("src")).toBe(
      `avatars/${lastWeek.rows[2].roster_id}.jpg`,
    );
    expect(head.getByText("Bo Girds")).toBeTruthy();
    expect(head.getByText("8-4")).toBeTruthy();
    expect(head.getByText("No change")).toBeTruthy();
    expect(head.getByText(/^Playoff/).textContent).toBe("Playoff 89%");
    expect((card.querySelector("[data-odds-bar]") as HTMLElement).style.width).toBe("89%");
  });

  it("shows In and a full bar for a clinched team, and Out and an empty bar for a team that is out", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    const fridge = cards()[0];
    const pukancun = cards()[10];
    expect(within(fridge).getByText(/^Playoff/).textContent).toBe("Playoff In");
    expect((fridge.querySelector("[data-odds-bar]") as HTMLElement).style.width).toBe("100%");
    expect(within(pukancun).getByText(/^Playoff/).textContent).toBe("Playoff Out");
    expect((pukancun.querySelector("[data-odds-bar]") as HTMLElement).style.width).toBe("0%");
  });

  it("shows a dash and no bar for a team with no odds", () => {
    render(<PowerRankings weeks={[firstWeek]} avatars={avatars} />);
    for (const card of cards()) {
      expect(within(card.querySelector("button")!).getByText("No odds")).toBeTruthy();
      expect(card.querySelector("[data-odds-bar]")).toBeNull();
    }
  });

  it("puts the note on the four parts after the last card", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    const note = screen.getByText(/rank from 1 to 12 in four parts/);
    expect(
      cards()[10].compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText("Playoff odds from 5,000 simulated seasons.")).toBeTruthy();
  });

  it("never shows a sum, a ratio, or a decimal on a card", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    for (const card of cards()) {
      expect(card.textContent).not.toMatch(/\d\.\d|\//);
    }
  });
});

describe("The manager link of rank 1", () => {
  it("puts a Manager page link to the rank-1 team in the action slot of the hero (AT-45)", () => {
    render(
      <PowerRankings weeks={rankings.weeks} avatars={avatars} managersHref="/2026/managers/" />,
    );
    const region = screen.getByRole("region", { name: "Rank 1" });
    const action = region.querySelector("[data-hero-slot='action']") as HTMLElement;
    const link = within(action).getByRole("link", { name: "Manager page" });
    // London Cooking is rank 1 of the latest week, and the ladder starts at rank 2.
    expect(lastWeek.rows[0].name).toBe("London Cooking");
    expect(link.getAttribute("href")).toBe(`/2026/managers/${lastWeek.rows[0].roster_id}/`);
  });

  it("follows the chosen week, so the link names the rank-1 team of that week", () => {
    render(
      <PowerRankings weeks={rankings.weeks} avatars={avatars} managersHref="/2026/managers/" />,
    );
    fireEvent.click(chip(firstWeek.week));
    expect(hero().getByRole("link", { name: "Manager page" }).getAttribute("href")).toBe(
      `/2026/managers/${firstWeek.rows[0].roster_id}/`,
    );
  });

  it("shows no link and no action slot when the season has no managers file", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    expect(hero().queryByRole("link", { name: "Manager page" })).toBeNull();
    expect(
      screen.getByRole("region", { name: "Rank 1" }).querySelector("[data-hero-slot='action']"),
    ).toBeNull();
  });
});

describe("An open card", () => {
  it("opens the chips, the blurb, and the manager link on a tap, then closes on a second tap", async () => {
    render(
      <PowerRankings weeks={rankings.weeks} avatars={avatars} managersHref="/2026/managers/" />,
    );
    // Lil Fridge is second, and ranks 1, 3, 6, and 2 on standing, form, schedule played, and scoring.
    const button = cardButton("Lil Fridge");
    const panel = panelOf(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(panel.getAttribute("hidden")).toBe("until-found");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hasAttribute("hidden")).toBe(false);
    const open = within(panel);
    // Lil Fridge is down 1, with a bye at 88% and the 1 seed.
    expect(open.getAllByRole("listitem").map((chip) => chip.textContent)).toEqual([
      "Stand 1",
      "Form 3",
      "Sched 6",
      "Pts 2",
      "Move Down1",
      "Bye 88%",
      "Seed 1",
    ]);
    expect(
      open.getByText(lastWeek.rows[1].blurb.map((sentence) => sentence.text).join(" ")),
    ).toBeTruthy();
    expect(panel.textContent).not.toMatch(/PR\./);
    expect(open.getByRole("link", { name: /Manager page/ }).getAttribute("href")).toBe(
      `/2026/managers/${lastWeek.rows[1].roster_id}/`,
    );
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    // The panel hides once the close ends, and find-in-page can still find its text.
    await waitFor(() => expect(panel.getAttribute("hidden")).toBe("until-found"));
  });

  it("shows no manager link when the season has no managers file", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    fireEvent.click(cardButton("Lil Fridge"));
    expect(screen.queryByRole("link", { name: /Manager page/ })).toBeNull();
  });

  it("opens a card with no blurb to the overview line and the chips only", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    const button = cardButton("Bo Girds");
    fireEvent.click(button);
    const panel = panelOf(button);
    // The one line of text is the overview: the rank, the record, and the move.
    expect([...panel.querySelectorAll("p")].map((line) => line.textContent)).toEqual([
      "Rank 3 · 8-4 · –No change",
    ]);
    expect(within(panel).getAllByRole("listitem")).toHaveLength(7);
  });

  it("closes every card when the week changes", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    fireEvent.click(cardButton("Lil Fridge"));
    fireEvent.click(chip(firstWeek.week));
    fireEvent.click(chip(lastWeek.week));
    expect(cardButton("Lil Fridge").getAttribute("aria-expanded")).toBe("false");
  });
});

describe("The week chips", () => {
  it("shows one chip per week in the file, with the last week chosen on load", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    const chips = within(screen.getByRole("tablist", { name: "Week" })).getAllByRole("tab");
    expect(chips.map((button) => button.textContent)).toEqual(
      rankings.weeks.map((week) => String(week.week)),
    );
    expect(chip(lastWeek.week).getAttribute("aria-selected")).toBe("true");
    expect(chip(firstWeek.week).getAttribute("aria-selected")).toBe("false");
  });

  it("puts the chips after the hero and before the first card", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    const group = screen.getByRole("tablist", { name: "Week" });
    const top = screen.getByRole("region", { name: "Rank 1" });
    expect(top.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      group.compareDocumentPosition(cards()[0]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows the cards of a week on a chip click, marks the chip, and sets the hash", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    fireEvent.click(chip(firstWeek.week));
    expect(chip(firstWeek.week).getAttribute("aria-selected")).toBe("true");
    expect(chip(lastWeek.week).getAttribute("aria-selected")).toBe("false");
    expect(cards().map((card) => card.textContent)).toEqual(
      firstWeek.rows.slice(1).map((row) => expect.stringContaining(row.name)),
    );
    expect(window.location.hash).toBe(`#week-${firstWeek.week}`);
  });

  it("picks the week that the hash names on load", () => {
    window.history.replaceState(null, "", `#week-${firstWeek.week}`);
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    expect(chip(firstWeek.week).getAttribute("aria-selected")).toBe("true");
    expect(hero().getByRole("heading", { name: firstWeek.rows[0].name })).toBeTruthy();
  });

  it("picks the last week when the hash names no week in the file", () => {
    window.history.replaceState(null, "", "#week-99");
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    expect(chip(lastWeek.week).getAttribute("aria-selected")).toBe("true");
  });
});

describe("Movement", () => {
  it("shows a dash for no change", () => {
    render(<Movement movement={0} />);
    expect(screen.getByText("–")).toBeTruthy();
    expect(screen.getByText("No change")).toBeTruthy();
  });

  it("shows a drawn down arrow with the count, and no arrow glyph", () => {
    render(<Movement movement={-3} />);
    expect(screen.getByText("Down").parentElement?.textContent).toBe("Down3");
    expect(document.querySelector("svg")?.dataset.arrow).toBe("down");
  });
});

describe("The final week", () => {
  it("labels the last week Final, says the ranking ends with the regular season, and shows no odds", () => {
    const { container } = render(
      <PowerRankings weeks={rankings.weeks} avatars={avatars} finalWeek={lastWeek.week} />,
    );
    expect(slots()).toEqual([
      ["eyebrow", `WEEK ${lastWeek.week} // POWER RANKINGS`],
      ["title", "London Cooking"],
      ["meta", "9-3 · Up4"],
      ["stats", "RankingFinal"],
    ]);
    expect(screen.getByText("The ranking ends with the regular season.")).toBeTruthy();
    const ladder = screen.getByRole("tabpanel");
    expect(ladder.textContent).not.toContain("%");
    expect(within(ladder).queryByText(/^Playoff/)).toBeNull();
    expect(container.querySelectorAll("[data-odds-bar]")).toHaveLength(0);
    expect(screen.queryByText("Odds = playoff")).toBeNull();
  });

  it("drops the bye and seed odds from an open card of the final week", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} finalWeek={lastWeek.week} />);
    const button = cardButton(lastWeek.rows[1].name);
    fireEvent.click(button);
    const panel = panelOf(button);
    expect(panel.textContent).not.toMatch(/Bye|Seed/);
  });

  it("keeps the odds of an earlier week", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} finalWeek={lastWeek.week} />);
    const earlier = rankings.weeks.at(-2)!.week;
    fireEvent.click(chip(earlier));
    expect(slots()[3][1]).toMatch(/^Playoff/);
    expect(screen.queryByText("The ranking ends with the regular season.")).toBeNull();
  });

  it("hides the line on the playoff odds on the final week, and an earlier week keeps it", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} finalWeek={lastWeek.week} />);
    const line = "Playoff odds from 5,000 simulated seasons.";
    expect(screen.queryByText(line)).toBeNull();
    fireEvent.click(chip(firstWeek.week));
    expect(screen.getByText(line)).toBeTruthy();
  });

  it("shows no Final label while the regular season runs", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={avatars} />);
    expect(screen.queryByText("Final")).toBeNull();
    expect(screen.queryByText("The ranking ends with the regular season.")).toBeNull();
  });
});
