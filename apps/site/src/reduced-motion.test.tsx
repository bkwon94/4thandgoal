import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, mock, onTestFinished } from "bun:test";
import { stubGlobal } from "../test/stubs";
import { apiTarget, analyzeResponse as fixtureJson } from "@cpc/analyzer/lib/fixtures/api";
import HomePage from "@/app/front-door/door-page";
import FrontPage from "@/app/front-page";
import WeekPage from "@/app/_routes/week/page";
import type { AnalyzeResponse } from "@cpc/analyzer/lib/analyze-types";
import type { Team } from "@cpc/analyzer/lib/api";
import type { Manager } from "@cpc/managers/schema/manager-types";
import AnalyzeResult from "@cpc/analyzer/form/analyze-result";
import { managers as managersFixture } from "@cpc/managers/fixtures/managers";
import { ManagerHero } from "@cpc/managers/page/manager-hero";
import { ManagersIndex } from "@cpc/managers/page/managers-index";
import { Roster } from "@cpc/managers/page/roster";
import { SeasonSoFar } from "@cpc/managers/page/season-so-far";
import { rankings } from "@cpc/rankings/fixtures/rankings";
import { PowerRankings } from "@cpc/rankings/chapters/power-rankings";
import { TradeForm } from "@cpc/analyzer/form/trade-form";
import { waiver } from "@/fixtures/waiver";
import { WarChest } from "@cpc/waiver/war-chest";
import { TeamPicker } from "@cpc/analyzer/form/team-picker";
import { week6, week8 } from "@cpc/week/fixtures/week-page";
import { AllMatchups } from "@cpc/week/chapters/all-matchups";
import { readFixtureSite } from "@/fixtures/sites";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import "@cpc/design/ui/sheet-jsdom";

beforeEach(() => readFixtureSite("cpc"));

beforeEach(() =>
  stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  ),
);

const player = (id: string, name: string) => ({
  player_id: id,
  name,
  position: "WR",
  nfl_team: "NYJ",
  headshot: `https://cdn.test/${id}.png`,
});

const TEAMS: Team[] = [
  {
    roster_id: 4,
    team: "Pukancun on 3",
    manager: "Ana",
    avatar: null,
    players: [player("p1", "Ana One")],
  },
  {
    roster_id: 12,
    team: "Blitz Bakers",
    manager: "Ben",
    avatar: null,
    players: [player("p3", "Ben One")],
  },
  {
    roster_id: 7,
    team: "Punt Punks",
    manager: "Cy",
    avatar: null,
    players: [player("p5", "Cy One")],
  },
];

function expectAtRest(element: HTMLElement) {
  for (let box: HTMLElement | null = element; box; box = box.parentElement) {
    expect(box.style.opacity).not.toBe("0");
    expect(box.style.transform).not.toMatch(/translate/);
  }
}

function expectInPlainFade(element: HTMLElement) {
  const root = element.closest<HTMLElement>("[data-trade-key]");
  expect(root, "the element is not inside the result").not.toBeNull();
  for (let box: HTMLElement | null = element; box; box = box.parentElement) {
    if (box !== root) expect(box.style.opacity).not.toBe("0");
    expect(box.style.transform).not.toMatch(/translate/);
  }
}

async function pickTeam(button: string | RegExp, team: string) {
  fireEvent.click(screen.getByRole("button", { name: button }));
  fireEvent.click(
    within(await screen.findByRole("dialog")).getByRole("button", { name: new RegExp(team) }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

async function pickPlayer(side: string, from: string, name: string) {
  fireEvent.click(screen.getByRole("button", { name: `Add a player ${side} gets` }));
  const open = within(await screen.findByRole("dialog"));
  fireEvent.click(open.getByRole("tab", { name: from }));
  fireEvent.click(open.getByRole("checkbox", { name: new RegExp(name) }));
  fireEvent.click(open.getByRole("button", { name: /^Done/ }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

describe("Reduced motion", () => {
  it("shows the Lean word still, in the plain fade of the result", () => {
    render(<AnalyzeResult doc={fixtureJson as AnalyzeResponse} />);
    expectInPlainFade(
      screen
        .getByRole("heading", { level: 2, name: "Lean yes" })
        .querySelector("[data-stable-id='lean-word']") as HTMLElement,
    );
  });

  it("shows the Bullets of the open tab still, in the plain fade of the result (AT-51)", () => {
    const doc = fixtureJson as AnalyzeResponse;
    render(<AnalyzeResult doc={doc} />);
    for (const bullet of doc.sides[0].bullets) {
      expectInPlainFade(within(screen.getByRole("tabpanel")).getByText(bullet.text));
    }
  });

  it("shows the fairness line at once", () => {
    const doc = fixtureJson as AnalyzeResponse;
    render(
      <AnalyzeResult
        doc={{ ...doc, fairness: { ...doc.fairness!, state: "fair", gives_more: null } }}
      />,
    );
    expect(screen.getByText("Fair")).toBeTruthy();
  });

  it("shows the picked team on its card at once", async () => {
    render(
      <TradeForm
        teams={TEAMS}
        target={apiTarget}
        finderOn={false}
        passphrase="localtest"
        onUnauthorized={() => {}}
      />,
    );
    await pickTeam("Pick Your Team", "Pukancun on 3");
    const card = screen.getByRole("region", { name: "Your Team gets" });
    expect(within(card).getByText("Pukancun on 3")).toBeTruthy();
    expectAtRest(card);
  });

  it("shows the Ready halo at its level at once", async () => {
    render(
      <TradeForm
        teams={TEAMS}
        target={apiTarget}
        finderOn={false}
        passphrase="localtest"
        onUnauthorized={() => {}}
      />,
    );
    await pickTeam("Pick Your Team", "Pukancun on 3");
    await pickTeam("Pick Team Two", "Blitz Bakers");
    const halo = document.querySelector<HTMLElement>("[data-halo]")!;
    expect(Number(halo.style.opacity)).toBeCloseTo(2 / 6, 2);
    expectAtRest(halo);
    await pickPlayer("Your Team", "Blitz Bakers", "Ben One");
    await pickPlayer("Team Two", "Pukancun on 3", "Ana One");
    expect(halo.style.opacity).toBe("1");
    expectAtRest(halo);
  });

  it("shows no sweep while the grade runs", async () => {
    stubGlobal(
      "fetch",
      mock(() => new Promise(() => {})),
    );
    render(
      <TradeForm
        teams={TEAMS}
        target={apiTarget}
        finderOn={false}
        passphrase="localtest"
        onUnauthorized={() => {}}
      />,
    );
    await pickTeam("Pick Your Team", "Pukancun on 3");
    await pickTeam("Pick Team Two", "Blitz Bakers");
    await pickPlayer("Your Team", "Blitz Bakers", "Ben One");
    await pickPlayer("Team Two", "Pukancun on 3", "Ana One");
    fireEvent.click(screen.getByRole("button", { name: "Grade the Trade" }));
    const status = screen
      .getByRole("region", { name: "Grading the Trade" })
      .querySelector("[aria-busy=true]") as HTMLElement;
    expect(status).not.toBeNull();
    expect(
      within(status)
        .queryAllByRole("presentation", { hidden: true })
        .filter((el) => el.tagName !== "IMG"),
    ).toEqual([]);
  });

  it("fades the headshots into the stage on the tap of Grade, with no rise and no blur", async () => {
    stubGlobal(
      "fetch",
      mock(() => new Promise(() => {})),
    );
    render(
      <TradeForm
        teams={TEAMS}
        target={apiTarget}
        finderOn={false}
        passphrase="localtest"
        onUnauthorized={() => {}}
      />,
    );
    await pickTeam("Pick Your Team", "Pukancun on 3");
    await pickTeam("Pick Team Two", "Blitz Bakers");
    await pickPlayer("Your Team", "Blitz Bakers", "Ben One");
    await pickPlayer("Team Two", "Pukancun on 3", "Ana One");
    fireEvent.click(screen.getByRole("button", { name: "Grade the Trade" }));
    const tokens = [
      ...screen
        .getByRole("region", { name: "Grading the Trade" })
        .querySelectorAll("[data-mesh-hole][title]"),
    ] as HTMLElement[];
    expect(tokens.map((token) => token.title)).toEqual(["Ben One", "Ana One"]);
    for (const token of tokens) {
      expect(token.style.transform).toBe("");
      expect(token.style.filter).toBe("");
    }
  });
});

describe("Reduced motion on the trade form", () => {
  it("adds a side and a picked row at rest, and removes a side at once", async () => {
    render(
      <TradeForm
        teams={TEAMS}
        target={apiTarget}
        finderOn={false}
        passphrase="localtest"
        onUnauthorized={() => {}}
      />,
    );
    await pickTeam("Pick Your Team", "Pukancun on 3");
    await pickTeam("Pick Team Two", "Blitz Bakers");
    await pickTeam("Add a team", "Punt Punks");
    expectAtRest(screen.getByRole("region", { name: "Team Three gets" }));

    await pickPlayer("Team Three", "Pukancun on 3", "Ana One");
    expectAtRest(
      within(screen.getByRole("list", { name: "Players Team Three gets" })).getByRole("listitem"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove Team Three" }));
    await waitFor(
      () => {
        if (screen.queryByRole("region", { name: "Team Three gets" }))
          throw new Error("The side is still there.");
      },
      { timeout: 50 },
    );
  });
});

describe("Reduced motion on the power rankings", () => {
  it("opens and closes a ladder card at once on the Open card", () => {
    render(<PowerRankings weeks={rankings.weeks} avatars={week6.avatars} />);
    const button = screen.getByRole("button", { name: /Lil Fridge/ });
    const card = button.closest<HTMLElement>(".open-card")!;
    const panel = document.getElementById(button.getAttribute("aria-controls") ?? "")!;
    expect(card.style.getPropertyValue("--oc-dur")).toBe("0.45s");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(panel.hasAttribute("hidden")).toBe(false);
    fireEvent.click(button);
    expect(card.dataset.open).toBe("false");
    expect(panel.getAttribute("hidden")).toBe("until-found");
  });
});

describe("Reduced motion on the Open card", () => {
  it("opens and closes a game card at once, with no height change, no blur, and no spring", () => {
    render(
      <AllMatchups
        matchups={week8.matchups}
        avatars={week8.avatars}
        managersHref="/2026/managers/"
      />,
    );
    const button = screen
      .getAllByRole("button")
      .find(
        (each) =>
          !each.hasAttribute("aria-label") && each.textContent?.includes("All You Need Is Love"),
      )!;
    const card = button.closest<HTMLElement>(".open-card")!;
    const panel = document.getElementById(button.getAttribute("aria-controls") ?? "")!;
    expect(card.style.getPropertyValue("--oc-dur")).toBe("0.45s");
    fireEvent.click(button);
    expect(card.dataset.open).toBe("true");
    expect(panel.hasAttribute("hidden")).toBe(false);
    fireEvent.click(button);
    expect(card.dataset.open).toBe("false");
    expect(panel.getAttribute("hidden")).toBe("until-found");
  });
});

describe("Reduced motion on the Index list", () => {
  it("opens and closes a row at once, with no height change, no blur, and no spring", () => {
    const managers = managersFixture.managers.map((entry, i) => ({
      ...entry,
      standing: i + 1,
      rank: i + 1,
      movement: 0,
      odds: { playoff: 50, bye: 10, seed: null, status: "open" as const },
      odds_change: 0,
    }));
    render(
      <ManagersIndex
        managers={{ season: 2026, through: 6, managers }}
        avatars={{}}
        managersHref="/2026/managers/"
      />,
    );
    const list = within(screen.getByRole("list", { name: "Index List" }));
    const head = within(list.getAllByRole("listitem")[0]).getByRole("button");
    const row = head.closest<HTMLElement>(".open-card")!;
    const panel = document.getElementById(head.getAttribute("aria-controls") ?? "")!;
    expect(row.style.getPropertyValue("--oc-dur")).toBe("0.45s");
    fireEvent.click(head);
    expect(row.dataset.open).toBe("true");
    expect(panel.hasAttribute("hidden")).toBe(false);
    fireEvent.click(head);
    expect(row.dataset.open).toBe("false");
    expect(panel.getAttribute("hidden")).toBe("until-found");
  });

  it("swaps the stage at once on a hover, with one layer and no wipe", () => {
    const managers = managersFixture.managers.map((entry, i) => ({
      ...entry,
      standing: i + 1,
      rank: i + 1,
      movement: 0,
      odds: { playoff: 50, bye: 10, seed: null, status: "open" as const },
      odds_change: 0,
    }));
    render(
      <ManagersIndex
        managers={{ season: 2026, through: 6, managers }}
        avatars={{}}
        managersHref="/2026/managers/"
      />,
    );
    const rows = within(screen.getByRole("list", { name: "Index List" })).getAllByRole("listitem");
    fireEvent.pointerEnter(rows[1]);
    const box = document.querySelector("[data-ix-stage]")!;
    expect(box.querySelectorAll(".ix-layer")).toHaveLength(1);
    expect(box.querySelector("[data-in]")).toBeNull();
    expect(box.querySelector('[data-hero-slot="title"]')?.textContent).toBe(managers[1].team.name);
  });
});

describe("Reduced motion on the waiver page", () => {
  it("turns the drift off and shows the top six at once", () => {
    render(
      <WarChest
        board={waiver}
        teams={week6.teams}
        avatars={week6.avatars}
        seasons={{ season: 2026, first: 2026 }}
        TeamPicker={TeamPicker}
      />,
    );
    const field = screen.getByRole("group", { name: "Top six" });
    expect(field.getAttribute("data-drift")).toBe("off");
    expect(within(field).getAllByRole("button")).toHaveLength(6);
    for (const orb of field.querySelectorAll("[data-reveal]")) {
      expect((orb as HTMLElement).style.transform).not.toMatch(/translate/);
    }
  });
});

async function expectBarsAtRest(box: HTMLElement, count: number) {
  const fills = [...box.querySelectorAll<HTMLElement>("[data-bar-fill]")];
  expect(fills).toHaveLength(count);
  await new Promise((done) => setTimeout(done, 50));
  for (const fill of fills) {
    expect(fill.style.transform).not.toMatch(/scale/);
    expect(fill.style.width || fill.style.height).toMatch(/%$/);
  }
}

describe("Reduced motion on the bars", () => {
  it("shows every share bar and median bar of the week page at its width at once", async () => {
    render(await WeekPage({ params: Promise.resolve({ season: "2026", week: "week-06" }) }));
    const bars = 1 + week6.matchups.length + (week6.median?.bars.length ?? 0);
    await expectBarsAtRest(screen.getByRole("main"), bars);
  });

  it("shows every playoff odds bar of the power rankings at its width at once", async () => {
    const { container } = render(<PowerRankings weeks={rankings.weeks} avatars={week6.avatars} />);
    await expectBarsAtRest(container, container.querySelectorAll("[data-odds-bar]").length);
  });

  it("shows every budget bar of the war chest at its height at once", async () => {
    const { container } = render(
      <WarChest
        board={waiver}
        teams={week6.teams}
        avatars={week6.avatars}
        seasons={{ season: 2026, first: 2026 }}
        TeamPicker={TeamPicker}
      />,
    );
    await expectBarsAtRest(
      within(container).getByRole("list", { name: "Budgets" }),
      waiver.budgets.length,
    );
  });
});

describe("Reduced motion on the static pages", () => {
  it("shows every week page chapter at once", async () => {
    render(await WeekPage({ params: Promise.resolve({ season: "2026", week: "week-06" }) }));
    const main = within(screen.getByRole("main"));
    expect(main.getByText("Week 06 // Matchup of the Week")).toBeTruthy();
    expect(main.getByRole("heading", { level: 1 }).textContent).toBe("behold the lamb by 5.34");
    expect(main.getByRole("region", { name: "The week in numbers" })).toBeTruthy();
    expect(main.getByText("Every game")).toBeTruthy();
    expect(main.getByRole("heading", { level: 2, name: "Game Changer" })).toBeTruthy();
    expect(main.getByText("WR · PIT · behold the lamb")).toBeTruthy();
    expect(main.getAllByText(week6.awards[0].title).length).toBeGreaterThan(0);
    expect(main.getByText("Position leaders")).toBeTruthy();
    expect(main.getAllByText(week6.trades[0].sides[0].players[0].name).length).toBeGreaterThan(0);
    const games = within(main.getByRole("region", { name: "Every game" }));
    expect(games.getAllByRole("button", { expanded: false, name: /\d/ })).toHaveLength(
      week6.matchups.length,
    );
    expect(main.getByText("The median game")).toBeTruthy();
    expect(main.getByText("Standings")).toBeTruthy();
    expect(main.getByText("Next week")).toBeTruthy();
  });

  it("shows every home page row at once", () => {
    render(<FrontPage />);
    expect(screen.getByRole("link", { name: /Week 6/ })).toBeTruthy();
    expect(screen.getByText("Oct 15 – Oct 19, 2026")).toBeTruthy();
  });

  it("fades the sheet of Your team in on the front door, with no move and no blur (AT-46 of front-door)", async () => {
    render(<HomePage />);
    const sheet = await screen.findByRole("dialog", { name: "Which team is yours?" });
    const row = within(sheet).getAllByRole("radio")[0];
    for (let box: HTMLElement | null = row; box; box = box.parentElement) {
      expect(box.style.transform).not.toMatch(/translate/);
      expect(box.style.filter).not.toMatch(/blur/);
    }
    await waitFor(() => expect(row.parentElement!.style.opacity).toBe("1"));
  });

  it("opens the strip of a Suggestion and moves it to another fact, with no move and no blur (AT-43, AT-44)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    localStorage.setItem("cpc.passphrase", "cornerstone-test");
    onTestFinished(() => localStorage.clear());
    render(<HomePage />);
    const [, first, second] = within(
      await screen.findByRole("group", { name: "Suggestions" }),
    ).getAllByRole("button");
    for (const chip of [first, second]) {
      fireEvent.click(chip);
      const name = chip.getAttribute("aria-label")!.split(":")[0];
      const strip = screen.getByRole("button", { name: `Open ${name}` });
      const box = strip.parentElement!.parentElement!;
      const parts = [box, ...box.querySelectorAll<HTMLElement>("*")];
      for (const part of parts) {
        expect(part.style.transform).not.toMatch(/translate|scale/);
        expect(part.style.filter).not.toMatch(/blur/);
        expect(part.style.height).not.toBe("0px");
      }
      const panel = document.getElementById(chip.getAttribute("aria-controls")!)!;
      expect(panel.contains(strip)).toBe(true);
      expect(panel.hasAttribute("hidden")).toBe(false);
      for (const part of [panel, ...panel.querySelectorAll<HTMLElement>("*")].filter((el) =>
        /(^|\s)transition-\[(grid|opacity)/.test(el.className),
      ))
        expect(part.className).toContain("motion-reduce:transition-none");
    }
  });

  it("keeps only the fades when a tapped Suggestion opens its Answer: no glide, blur, or spring (AT-46 of front-door)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    localStorage.setItem("cpc.passphrase", "cornerstone-test");
    onTestFinished(() => localStorage.clear());
    render(<HomePage />);
    const chip = within(await screen.findByRole("group", { name: "Suggestions" })).getAllByRole(
      "button",
    )[1];
    const name = chip.getAttribute("aria-label")!.split(":")[0];
    fireEvent.click(chip);
    fireEvent.click(chip);
    const answer = await screen.findByRole("article", { name });
    const bubble = within(answer).getByText(name, { selector: "p" });
    const ask = screen.getByRole("form", { name: "Ask" });
    for (const part of [bubble, ask]) {
      for (let box: HTMLElement | null = part; box; box = box.parentElement) {
        expect(box.style.transform).not.toMatch(/translate|scale/);
        expect(box.style.filter).not.toMatch(/blur/);
      }
    }
    await waitFor(() => expect(bubble.style.opacity).toBe("1"));
  });
});

describe("Reduced motion on the first question of the front door", () => {
  it("fades the ask box in at the foot of the Thread, with no glide (AT-46 of front-door)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    onTestFinished(() => localStorage.clear());
    render(<HomePage />);
    await screen.findByRole("group", { name: "Suggestions" });
    const box = screen.getByRole("form", { name: "Ask" });
    await waitFor(() => expect(box.parentElement!.style.opacity).toBe("1"));
    fireEvent.change(within(box).getByRole("textbox", { name: "Ask a question" }), {
      target: { value: "who am i playing sunday" },
    });
    fireEvent.submit(box);
    await screen
      .findByRole("region", { name: "Thread" })
      .then(() => screen.findByRole("button", { name: "Clear" }));
    const shown = screen.getByRole("form", { name: "Ask" });
    const boxes: HTMLElement[] = [];
    for (let part: HTMLElement | null = shown; part; part = part.parentElement) boxes.push(part);
    expect(boxes.some((part) => part.style.opacity === "0")).toBe(true);
    for (const part of boxes) expect(part.style.transform).not.toMatch(/translate|scale/);
    await waitFor(() => expect(boxes.every((part) => part.style.opacity !== "0")).toBe(true));
  });
});

function managerWithOdds(): Manager {
  const entry = managersFixture.managers[0] as Manager;
  return {
    ...entry,
    standing: 1,
    rank: 2,
    movement: 0,
    odds: { playoff: 63, bye: 20, seed: 3, status: "open" },
    odds_change: 0,
  };
}

describe("Reduced motion on the manager page", () => {
  it("shows the final grade letter and the final playoff percent at once", async () => {
    render(
      <ManagerHero manager={managerWithOdds()} avatar="avatars/1.jpg" teams={12} through={9} />,
    );
    const numbers = screen.getByRole("group", { name: "Hero Numbers" });
    const odds = numbers.children[0].children[1] as HTMLElement;
    const grade = screen.getByRole("button", { name: /^Grade D/ });
    expect(grade.textContent).toBe("D");
    expect(odds.textContent).toBe("63%");
    await waitFor(() => expectAtRest(grade), { timeout: 50 });
    await new Promise((done) => setTimeout(done, 50));
    expect(odds.textContent).toBe("63%");
  });

  it("shows the four slot tiles at rest at once", async () => {
    render(<Roster manager={managerWithOdds()} teams={12} />);
    const lines = within(screen.getByRole("list", { name: "Slot Ranks" })).getAllByRole("listitem");
    expect(lines.map((line) => line.textContent)).toEqual([
      "QB12thof 12 · fine",
      "RB9thof 12 · deep",
      "WR2ndof 12 · thin",
      "TE4thof 12 · deep",
    ]);
    await waitFor(() => lines.forEach((line) => expectAtRest(line)), { timeout: 50 });
  });

  it("shows the points line whole, with no draw in progress", async () => {
    render(<SeasonSoFar manager={managerWithOdds()} teams={12} />);
    const line = screen.getByRole("img", { name: "Points per week against the league median" });
    const team = line.querySelector("[data-draw]")!;
    await waitFor(() => expect(team.getAttribute("stroke-dasharray")).toMatch(/^1(px)? /), {
      timeout: 50,
    });
    await waitFor(
      () =>
        line
          .querySelectorAll("[data-result]")
          .forEach((dot) => expect((dot as HTMLElement).style.opacity).not.toBe("0")),
      { timeout: 50 },
    );
  });

  it("shows each arc of the Grade dial lit at once, with no wait and no stagger", async () => {
    render(<SeasonSoFar manager={managerWithOdds()} teams={12} />);
    const dial = screen.getByRole("list", { name: "Grade Dial" });
    const arcs = within(dial).getAllByRole("img");
    const lit = () =>
      arcs.map((arc) => arc.querySelectorAll('[data-blade][data-on="true"]').length);
    expect(lit()).toEqual([12, 9, 3]);
    await new Promise((done) => setTimeout(done, 50));
    expect(dial.hasAttribute("data-wait")).toBe(false);
    expect(lit()).toEqual([12, 9, 3]);
  });
});

describe("Reduced motion in the CSS of the Open card", () => {
  it("sets --oc-dur to 0s in a reduced-motion rule, so the server HTML and the client render match", () => {
    const css = readFileSync(join(import.meta.dir, "app/globals.css"), "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.open-card \{\s*--oc-dur: 0s !important;/,
    );
  });
});
