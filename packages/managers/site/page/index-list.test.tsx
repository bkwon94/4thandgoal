/**
 * Tests for the Index list part with the rows of the real CPC week 8 files.
 * They check a chip with no team, the letter roll that keeps the name of a row as one plain text, the Live name of a renamed team, and the sticky top of the stage.
 */
import { LiveNames, type PublishedTeam } from "@cpc/league/live-names";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import managersJson from "../../../../apps/site/src/fixtures/sites/cpc/public/2026/managers.json";
import rankingsJson from "../../../../apps/site/src/fixtures/sites/cpc/public/2026/rankings.json";
import { managersFileSchema } from "../schema/managers";
import { IndexList, type IndexRow } from "./index-list";
import { indexRows } from "./managers-index";

const LEAGUE = "1386167364424318976";

// The Live names of three renamed teams, by place in the ledger: a longer name, a shorter name, and one with emoji of more
// than one code point. The third team has one word, so the new name has more words than the old one.
const RENAMED = ["The Chili's Baby Back Gibbs Appreciation Society", "Nix", "👩‍👩‍👧 Bijan 🏳️‍🌈 Mustard"];

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  sessionStorage.clear();
});

/* The two Sleeper answers over the global fetch, with the Live name of each renamed row. */
function stubSleeper(rows: IndexRow[]) {
  const rosters = rows.map((row) => ({ roster_id: row.id, owner_id: `u${row.id}` }));
  const users = rows.map((row, i) => ({
    user_id: `u${row.id}`,
    display_name: row.name,
    metadata: { team_name: RENAMED[i] ?? row.name },
  }));
  spyOn(globalThis, "fetch").mockImplementation((async (url: string | URL | Request) =>
    Response.json(
      String(url).endsWith("/rosters") ? rosters : users,
    )) as unknown as typeof globalThis.fetch);
}

/* The published teams of the rows. */
function published(rows: IndexRow[]): PublishedTeam[] {
  return rows.map((row) => ({ rosterId: row.id, names: [row.name], avatarUrl: null }));
}

/* The muted letters and the ink letters of each row. A word is a run of letters, so the words join with one space. */
function rowNames() {
  const list = screen.getByRole("list", { name: "Index List" });
  return [...list.querySelectorAll(".ix-name")].map((name) => ({
    muted: name.textContent,
    ink: [...name.querySelectorAll(".ix-word")]
      .map((word) =>
        [...word.querySelectorAll(".ix-glyph")].map((g) => g.getAttribute("data-ch")).join(""),
      )
      .join(" "),
  }));
}

const both = (name: string) => ({ muted: name, ink: name });

/* The ledger rows of CPC week 8, from the published rankings and managers files, in power-ranking order. */
function cpcRows(): IndexRow[] {
  const { managers } = managersFileSchema.parse(managersJson);
  // The managers package holds no rankings type, so the test names the three fields it reads.
  const last = rankingsJson.weeks.at(-1)!.rows as unknown as {
    roster_id: number;
    rank: number;
    odds: { playoff: number };
  }[];
  return last.map((row) => {
    const entry = managers.find((each) => each.roster_id === row.roster_id)!;
    return {
      id: row.roster_id,
      place: row.rank,
      name: entry.team.name,
      avatar: `avatars/${row.roster_id}.jpg`,
      href: `/2026/managers/${row.roster_id}/`,
      odds: row.odds.playoff,
      seed: null,
      // Every team has clinched, as in the last week of a season, so Bubble and Out hold no team.
      group: "in",
      facts: "",
      grade: entry.grade,
    };
  });
}

describe("IndexList", () => {
  it("makes the Playoff Race chips one Tab stop, and ArrowRight moves the focus to the next chip", () => {
    render(<IndexList rows={cpcRows()} teams={12} />);
    const chips = within(screen.getByRole("group", { name: "Playoff Race" })).getAllByRole(
      "button",
    );
    // One chip holds the Tab stop of the row. Each other chip leaves the Tab order.
    expect(chips.map((chip) => chip.tabIndex)).toEqual([0, -1, -1, -1]);
    chips[0].focus();
    fireEvent.keyDown(chips[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(chips[1]);
    // The arrow moves the focus, and the filter stays on All until a press.
    expect(chips[0].getAttribute("aria-pressed")).toBe("true");
  });

  it("clears the filter to All on a second press of the pressed chip", () => {
    render(<IndexList rows={cpcRows()} teams={12} />);
    const chips = within(screen.getByRole("group", { name: "Playoff Race" }));
    const into = chips.getByRole("button", { name: /^In/ });
    fireEvent.click(into);
    expect(into.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(into);
    expect(chips.getByRole("button", { name: /All/ }).getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps a chip with no team in view with a count of 0, and it cannot be pressed", () => {
    render(<IndexList rows={cpcRows()} teams={12} />);
    const chips = within(screen.getByRole("group", { name: "Playoff Race" }));
    const out = chips.getByRole("button", { name: /Out/ });
    expect(out.textContent).toBe("Out0");
    expect(out.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(out);
    expect(chips.getByRole("button", { name: /All/ }).getAttribute("aria-pressed")).toBe("true");
    expect(
      within(screen.getByRole("list", { name: "Index List" })).getAllByRole("listitem"),
    ).toHaveLength(12);
  });

  it("gives each letter of a name its own roll window, and keeps the name as one text for a reader", () => {
    render(<IndexList rows={cpcRows()} teams={12} />);
    // happy-dom gives each span of a letter a space in the computed name, so the match ignores the spaces.
    const head = screen.getByRole("button", {
      name: (name) => name.replaceAll(" ", "").includes("TheBlueTent"),
    });
    // "The Blue Tent" has 11 letters and two spaces. The spaces stay plain spaces, so the name wraps between words.
    expect(head.querySelectorAll(".ix-letter")).toHaveLength(11);
    expect(head.querySelector(".ix-name")?.textContent).toBe("The Blue Tent");
  });

  it("shows the Live name of each renamed team in the muted letters and in the ink letters", async () => {
    // The first and the third row are in the bubble, so the Bubble chip remounts the list with them.
    const rows = cpcRows().map((row, i) => ({
      ...row,
      group: i % 2 === 0 ? ("bubble" as const) : ("in" as const),
    }));
    const live = rows.map((row, i) => RENAMED[i] ?? row.name);
    stubSleeper(rows);
    render(
      <>
        <IndexList rows={rows} teams={12} />
        <LiveNames leagueId={LEAGUE} teams={published(rows)} />
      </>,
    );
    // The published names show first. The stage holds the first row.
    expect(rowNames()).toEqual(rows.map((row) => both(row.name)));
    const stage = document.querySelector<HTMLElement>("[data-ix-stage]")!;
    await waitFor(() => expect(stage.querySelector("h2")?.textContent).toBe(live[0]));
    // The label of the stage region has the Live name too, so a reader and the floor find the region by it.
    expect(within(stage).getByRole("region", { name: `Stage: ${live[0]}` })).toBeTruthy();
    await waitFor(() => expect(rowNames()).toEqual(live.map(both)));

    // An open row keeps both copies, and its hidden label has the Live name too.
    const list = within(screen.getByRole("list", { name: "Index List" }));
    const third = list.getAllByRole("listitem")[2];
    fireEvent.click(within(third).getAllByRole("button")[0]);
    expect(third.getAttribute("data-open")).toBe("true");
    expect(rowNames()).toEqual(live.map(both));
    expect(third.querySelector("a")?.textContent).toContain(` of ${live[2]}`);

    // A focus moves the row to the stage, which shows the Live name in its new layer.
    fireEvent.focus(within(third).getAllByRole("button")[0]);
    await waitFor(() =>
      expect(stage.querySelector(".ix-layer:not([data-under]) h2")?.textContent).toBe(live[2]),
    );
    expect(
      stage.querySelector(".ix-layer:not([data-under]) [aria-label]")?.getAttribute("aria-label"),
    ).toBe(`Stage: ${live[2]}`);

    // A filter remounts the list with the Live names, and the way back does too.
    const chips = within(screen.getByRole("group", { name: "Playoff Race" }));
    fireEvent.click(chips.getByRole("button", { name: /Bubble/ }));
    expect(rowNames()).toEqual(live.filter((_, i) => i % 2 === 0).map(both));
    fireEvent.click(chips.getByRole("button", { name: /All/ }));
    expect(rowNames()).toEqual(live.map(both));
  });

  it("keeps the published name of a row that is not a name of its team in the published teams", async () => {
    // A managers page of another season holds the names of other teams under the same roster ids.
    const rows = cpcRows();
    stubSleeper(rows);
    const teams = published(rows).map((team) => ({ ...team, names: [`Season ${team.rosterId}`] }));
    render(
      <>
        <p data-testid="probe">{teams[0].names[0]}</p>
        <IndexList rows={rows} teams={12} />
        <LiveNames leagueId={LEAGUE} teams={teams} />
      </>,
    );
    // The probe shows that the Sleeper calls answered.
    await waitFor(() => expect(screen.getByTestId("probe").textContent).toBe(RENAMED[0]));
    expect(rowNames()).toEqual(rows.map((row) => both(row.name)));
  });

  it("sticks the stage under the band by the band height token", () => {
    const { container } = render(<IndexList rows={cpcRows()} teams={12} />);
    const stage = container.querySelector("[data-ix-stage]")!;
    // The token grows by the Deadline banner, so the stage follows the band when the banner shows.
    expect(stage.className).toContain("desktop:sticky");
    expect(stage.className).toContain(
      "desktop:top-[calc(var(--spacing-band-height)+var(--spacing-sp-4))]",
    );
  });
});

describe("The Index list after the regular season", () => {
  /* The managers of the real CPC file with the seeds of the 2025 brackets of cpc: seeds 1 to 6 play in the winners bracket. */
  function finalRows(): IndexRow[] {
    const file = managersFileSchema.parse(managersJson);
    const managers = file.managers.map((entry, i) => ({
      ...entry,
      standing: i + 1,
      rank: i + 1,
      movement: 0,
      odds: { playoff: 100, bye: 0, seed: i + 1, status: "in" as const },
      odds_change: null,
    }));
    const seeds = Object.fromEntries(
      managers.map((manager, i) => [manager.roster_id, { seed: i + 1, playoffs: i < 6 }]),
    );
    return indexRows({ season: 2026, through: 14, managers }, {}, "/2026/managers/", seeds);
  }

  it("shows the chips All, In, and Out, with no Bubble", () => {
    render(<IndexList rows={finalRows()} teams={12} final />);
    const chips = within(screen.getByRole("group", { name: "Playoff Race" })).getAllByRole(
      "button",
    );
    expect(chips.map((chip) => chip.textContent)).toEqual(["All12", "In6", "Out6"]);
  });

  it("shows the final seed of each row and no percent", () => {
    render(<IndexList rows={finalRows()} teams={12} final />);
    const list = screen.getByRole("list", { name: "Index List" });
    // The open panel of a row holds the weights of the grade dial, so the check reads the row heads only.
    const heads = [...list.querySelectorAll(".ix-cells")].map((head) => head.textContent);
    expect(heads).toHaveLength(12);
    expect(heads.filter((head) => head?.includes("%"))).toEqual([]);
    expect(within(list).getAllByText(/^Seed \d+$/)).toHaveLength(12);
    expect(finalRows()[0].facts).not.toContain("%");
    expect(finalRows()[0].facts).toContain("Seed 1");
  });

  it("keeps the Bubble chip while the regular season runs", () => {
    render(<IndexList rows={cpcRows()} teams={12} />);
    const chips = within(screen.getByRole("group", { name: "Playoff Race" })).getAllByRole(
      "button",
    );
    expect(chips.map((chip) => chip.textContent?.replace(/\d+$/, ""))).toEqual([
      "All",
      "In",
      "Bubble",
      "Out",
    ]);
  });
});
