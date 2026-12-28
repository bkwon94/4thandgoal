import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, mock } from "bun:test";
import fixture from "../fixtures/cpc-2025.json";
import median from "../fixtures/cpc-2026-median.json";
import { looksOf } from "../player/deck-state";
import { type Card, type CardId, type Deck, wrappedSchema } from "../schema/wrapped";
import { CardView } from "./card-view";
import { MAX_ROWS, collapseOf } from "./parts";

afterEach(cleanup);

const wrapped = wrappedSchema.parse(fixture);
const decks = [wrapped.league, ...wrapped.managers];

function renderCard(deck: Deck, card: Card) {
  const index = deck.cards.indexOf(card);
  return render(
    <CardView
      card={card}
      deck={deck.cards}
      look={looksOf(deck.cards.map((each) => each.id))[index]!}
      scope="Cornerstone League · 2025"
      team={deck.team}
      avatars={{}}
      openDeck={() => {}}
      season={2025}
      yourTeam={deck.team?.roster_id ?? null}
    />,
  );
}

function renderEach(check: (node: HTMLElement, card: Card, deck: Deck) => void) {
  for (const deck of decks) {
    for (const card of deck.cards) {
      const { container, unmount } = renderCard(deck, card);
      check(container, card, deck);
      unmount();
    }
  }
}

function lookOf(node: HTMLElement) {
  const frame = node.querySelector(".wr-card-in")!;
  return { family: frame.getAttribute("data-family"), ground: frame.getAttribute("data-ground") };
}

const LEAGUE_ORDER: CardId[] = [
  "L1",
  "L2",
  "L3",
  "L4",
  "L5",
  "L6",
  "L7",
  "L8",
  "L9",
  "L10",
  "L11",
  "L12",
  "L14",
  "L13",
];
const MANAGER_ORDER: CardId[] = [
  "M1",
  "M15",
  "M2",
  "M3",
  "M4",
  "M8",
  "M5",
  "M6",
  "M7",
  "M9",
  "M10",
  "M11",
  "M12",
  "M13",
  "M14",
];
const LEAGUE_DROPS: CardId[] = ["L2", "L4", "L5", "L11", "L12"];
const MANAGER_DROPS: CardId[] = ["M3", "M6", "M7", "M8", "M11", "M15"];

function decksDropping(order: CardId[], drops: CardId[]): CardId[][] {
  return Array.from({ length: 2 ** drops.length }, (_, mask) => {
    const dropped = new Set(drops.filter((_, bit) => mask & (2 ** bit)));
    return order.filter((id) => !dropped.has(id));
  });
}

const medianDeck: Deck = {
  team: median.team,
  cards: median.cards.map((card) => wrappedSchema.shape.league.shape.cards.element.parse(card)),
};

describe("CardView", () => {
  it("keeps the neighbor rule in each of the 64 manager decks and the 32 league decks that drop cards", () => {
    const decksOf = [
      ...decksDropping(MANAGER_ORDER, MANAGER_DROPS),
      ...decksDropping(LEAGUE_ORDER, LEAGUE_DROPS),
    ];
    expect(decksOf).toHaveLength(96);
    const faults = decksOf.flatMap((ids) => {
      const looks = looksOf(ids);
      return looks
        .slice(1)
        .flatMap((look, index) =>
          look.family === looks[index]!.family || look.ground === looks[index]!.ground
            ? [`${ids[index]} ${ids[index + 1]} in ${ids.join(" ")}`]
            : [],
        );
    });
    expect(faults).toEqual([]);
  });

  it("puts the luck card of the league before the titles, and the median card after the record", () => {
    expect(wrapped.league.cards.map((card) => card.id).slice(-2)).toEqual(["L14", "L13"]);
    const woody = wrapped.managers.find((deck) => deck.team?.manager === "dkim475")!;
    expect(woody.cards.map((card) => card.id)).toEqual(MANAGER_ORDER.filter((id) => id !== "M15"));
  });

  it("shows the luck rank of dkim475 over 3 rails, each with a plain line and a puck at its factor rank", () => {
    const woody = wrapped.managers.find((deck) => deck.team?.manager === "dkim475")!;
    const card = woody.cards.find((each) => each.id === "M5")!;
    const { container } = renderCard(woody, card);
    const rank = container.querySelector(".wr-rank")!.textContent;
    expect(rank).toContain("12th");
    expect(rank).toContain("Your luck rank");
    expect(rank).toContain("of 12");
    const rails = [...container.querySelectorAll(".wr-rail")].map((rail) => [
      rail.querySelector(".wr-rail-name")!.textContent,
      rail.querySelector(".wr-puck")!.textContent,
    ]);
    expect(rails).toEqual([
      ["Opponents scored 1,486.50 against you", "10"],
      ["Your opponents scored 57.46 under their projections", "9"],
      ["74 of your 126 starts scored under projection", "6"],
    ]);
    expect(container.querySelector(".wr-rail-ends")!.textContent).toBe("LuckiestUnluckiest");
    expect(container.querySelector(".wr-viz")!.textContent).not.toContain("schedule");
  });

  it("shows the draft grade of dkim475 with its 2 best and its 2 worst picks, each with a headshot and a surplus bar", () => {
    const woody = wrapped.managers.find((deck) => deck.team?.manager === "dkim475")!;
    const card = woody.cards.find((each) => each.id === "M9")!;
    const { container } = renderCard(woody, card);
    expect(container.querySelector(".wr-grade-letter")!.textContent).toBe("F");
    expect(container.querySelector(".wr-grade-rank")!.textContent).toBe(
      "Your draft grade11th of 12",
    );
    const picks = [...container.querySelectorAll(".wr-pick")].map((pick) => [
      pick.querySelector(".wr-pick-name")!.textContent,
      pick.querySelector(".wr-pick-meta")!.textContent,
      pick.querySelector(".wr-pick-surplus")!.textContent,
      pick.querySelector(".wr-pick-bar")!.getAttribute("data-sign"),
    ]);
    expect(picks).toEqual([
      ["Christian McCaffrey", "$64 · 356.9 pts", "+174.5", "over"],
      ["Rhamondre Stevenson", "$1 · 79.3 pts", "+57.8", "over"],
      ["Joe Burrow", "$24 · 15.9 pts", "−156.7", "under"],
      ["Derrick Henry", "$63 · 48.0 pts", "−131.8", "under"],
    ]);
    expect(
      [...container.querySelectorAll(".wr-pick")].every((pick) => pick.querySelector(".wr-face")),
    ).toBe(true);
    expect(container.querySelector(".wr-viz-key")!.textContent).toBe(
      "Bars: over or under what the price buys.",
    );
  });

  it("draws one step per team by its luck score and names the 2 luckiest and the 2 unluckiest teams", () => {
    const card = wrapped.league.cards.find((each) => each.id === "L14")!;
    const { container } = renderCard(wrapped.league, card);
    const steps = [...container.querySelectorAll<HTMLElement>(".wr-step")];
    expect(steps.map((step) => step.style.getPropertyValue("--f"))).toEqual([
      "0",
      "0.1481",
      "0.2222",
      "0.2222",
      "0.4815",
      "0.6667",
      "0.7778",
      "0.7778",
      "0.8519",
      "0.8519",
      "0.8889",
      "1",
    ]);
    expect(steps.map((step) => step.getAttribute("data-lit"))).toEqual([
      "lucky",
      "lucky",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      "unlucky",
      "unlucky",
    ]);
    const ends = [...container.querySelectorAll(".wr-end")].map((end) => [
      end.querySelector(".wr-end-rank")!.textContent,
      end.querySelector(".wr-end-name")!.textContent,
    ]);
    expect(ends).toEqual([
      ["1st", "Super Lamario Bros"],
      ["2nd", "Lieutenant Dan's Legs"],
      ["11th", "Worst Chase Scenario"],
      ["12th", "Woody's World"],
    ]);
  });

  it("names the best and the worst draft under the steal and the bust", () => {
    const card = wrapped.league.cards.find((each) => each.id === "L9")!;
    const { container } = renderCard(wrapped.league, card);
    const line = container.querySelector(".wr-draft-line")!.textContent;
    expect(line).toContain("Best draft A To Infinity and Bijan");
    expect(line).toContain("Worst draft F TOP HEAVY");
  });

  it("renders the median card and the split record from the real facts of cpc 2026", () => {
    const [m1, m15] = medianDeck.cards;
    const first = renderCard(medianDeck, m1!);
    expect(first.container.querySelector(".wr-split")!.textContent).toBe(
      "10-4 head-to-head7-7 against the median",
    );
    first.unmount();
    const { container } = renderCard(medianDeck, m15!);
    expect(container.querySelector(".wr-card-in")!.getAttribute("data-family")).toBe("path");
    expect(container.querySelectorAll("[data-hero]")).toHaveLength(1);
    expect(container.querySelector(".wr-seed-num")!.textContent).toBe("5th");
    expect(container.querySelector(".wr-seed-was")!.textContent).toBe("3rd on head-to-head alone");
    const weeks = [...container.querySelectorAll(".wr-median-week")];
    expect(weeks.map((week) => week.textContent)).toEqual(
      Array.from({ length: 14 }, (_, index) => String(index + 1)),
    );
    const lit = (kind: string) =>
      weeks
        .filter((week) => week.getAttribute("data-lit") === kind)
        .map((week) => week.textContent);
    expect(lit("lucky")).toEqual(["2", "4", "6", "12", "13"]);
    expect(lit("unlucky")).toEqual(["9", "10"]);
    expect(
      weeks.filter((week) => week.hasAttribute("data-ring")).map((week) => week.textContent),
    ).toEqual(["12"]);
    expect(container.querySelector(".wr-viz-key")!.textContent).toBe(
      "Gold: won under the median. Rose: lost over it.",
    );
  });

  it("shows no struck seed and no ring on the median card of a team with the same seed and no such week", () => {
    const [, m15] = medianDeck.cards;
    if (m15?.id !== "M15") throw new Error("no M15 card");
    const flat = {
      ...m15,
      data: {
        ...m15.data,
        seed_without: m15.data.seed,
        lucky_wins: [],
        unlucky_losses: [],
        biggest: null,
        weeks: m15.data.weeks.map((week) => ({ ...week, median_won: week.won })),
      },
    };
    const { container } = renderCard({ ...medianDeck, cards: [medianDeck.cards[0]!, flat] }, flat);
    expect(container.querySelector(".wr-seed-was")).toBeNull();
    expect(container.querySelector("[data-ring]")).toBeNull();
    expect(container.querySelector("[data-lit]")).toBeNull();
  });

  it("shows no split record on the record card of a season with no median game", () => {
    for (const deck of wrapped.managers) {
      const card = deck.cards[0]!;
      const { container, unmount } = renderCard(deck, card);
      expect(container.querySelector(".wr-split")).toBeNull();
      unmount();
    }
  });

  it("never shows two neighbor cards of a deck with the same family or the same ground", () => {
    for (const deck of decks) {
      const looks = deck.cards.map((card) => {
        const { container, unmount } = renderCard(deck, card);
        const look = { id: card.id, ...lookOf(container) };
        unmount();
        return look;
      });
      looks.slice(1).forEach((look, index) => {
        const before = looks[index]!;
        expect({ pair: `${before.id} ${look.id}`, same: look.family === before.family }).toEqual({
          pair: `${before.id} ${look.id}`,
          same: false,
        });
        expect({ pair: `${before.id} ${look.id}`, same: look.ground === before.ground }).toEqual({
          pair: `${before.id} ${look.id}`,
          same: false,
        });
      });
    }
  });

  it("gives each card of each deck exactly one hero", () => {
    renderEach((node, card) => {
      expect({ id: card.id, heroes: node.querySelectorAll("[data-hero]").length }).toEqual({
        id: card.id,
        heroes: 1,
      });
    });
  });

  it("shows no table of more than 4 rows on any card of any deck", () => {
    expect(MAX_ROWS).toBe(4);
    renderEach((node, card) => {
      for (const table of node.querySelectorAll("ol, ul, table")) {
        const rows = table.querySelectorAll(":scope > li, :scope > tbody > tr, :scope > tr").length;
        expect({ id: card.id, rows: rows <= MAX_ROWS }).toEqual({ id: card.id, rows: true });
      }
    });
  });

  it("names each manager and title on the titles card, one page at a time, yours first", () => {
    const card = wrapped.league.cards.find((each) => each.id === "L13");
    if (card?.id !== "L13") throw new Error("no L13 card");
    const yours = card.data[3]!.team.roster_id;
    const { container } = render(
      <CardView
        card={card}
        deck={wrapped.league.cards}
        look={{ family: "number", ground: "brand" }}
        scope="scope"
        team={null}
        avatars={{}}
        openDeck={() => {}}
        season={2025}
        yourTeam={yours}
      />,
    );
    const pages = [...container.querySelectorAll(".wr-awards")];
    const names = pages.flatMap((page) =>
      [...page.querySelectorAll(".wr-award-team")].map((name) => name.textContent),
    );
    expect(names.toSorted()).toEqual(card.data.map((award) => award.team.team).toSorted());
    expect(pages.filter((page) => page.getAttribute("data-shown") === "true")).toHaveLength(1);
    expect(pages[0]!.querySelector(".wr-award-team")!.textContent).toBe(card.data[3]!.team.team);
  });

  it("draws the stat of each title against each team of the league", () => {
    for (const deck of wrapped.managers) {
      const card = deck.cards.find((each) => each.id === "M14");
      if (card?.id !== "M14") throw new Error("no M14 card");
      const { container, unmount } = renderCard(deck, card);
      const bars = [...container.querySelectorAll(".wr-league-bar")];
      expect(bars).toHaveLength(card.data.league.length);
      expect(bars.filter((bar) => bar.getAttribute("data-yours") === "true")).toHaveLength(1);
      expect(container.querySelector(".wr-league-avg")).not.toBeNull();
      expect(container.querySelectorAll(".wr-league-count")).toHaveLength(0);
      expect(container.querySelector(".wr-league-key")!.textContent).toContain("league average");
      unmount();
    }
  });

  it("draws the collapse from the win chance at each kickoff, then the final at 0", () => {
    const deck = decks.find((each) =>
      each.cards.some((card) => card.id === "M6" && collapseOf(card.data.breaks) !== null),
    )!;
    const card = deck.cards.find((each) => each.id === "M6")!;
    if (card.id !== "M6") throw new Error("no M6 card");
    const brk = collapseOf(card.data.breaks)!;
    const { container } = renderCard(deck, card);
    const points = [...container.querySelectorAll(".wr-chance-plot .wr-pt")];
    expect(brk.chances.length).toBeGreaterThan(2);
    expect(points).toHaveLength(brk.chances.length + 1);
    expect(points.at(-1)!.getAttribute("data-end")).toBe("true");
    expect(points.filter((point) => point.getAttribute("data-peak") === "true")).toHaveLength(1);
  });

  it("ends each rolled number on its exact value", () => {
    renderEach((node) => {
      for (const roll of node.querySelectorAll(".wr-roll")) {
        const shown = [...roll.querySelectorAll(".wr-roll-in > span")]
          .map((part) => {
            const column = part.querySelector<HTMLElement>(".wr-col");
            return column ? column.style.getPropertyValue("--n") : part.textContent;
          })
          .join("");
        expect(shown).toBe(roll.querySelector(".sr-only")?.textContent ?? "");
      }
    });
  });

  it("names in the text no player and no game that the hero or the chart of the card does not show", () => {
    const faults: string[] = [];
    for (const card of wrapped.league.cards) {
      if (card.id === "L9") {
        const hidden = [...card.data.steals.slice(1), ...card.data.busts.slice(1)];
        faults.push(
          ...hidden
            .filter((t) => card.text.includes(t.player.name))
            .map((t) => `L9 ${t.player.name}`),
        );
      }
      if (card.id === "L10") {
        const hidden = [...card.data.surprises.slice(2), ...card.data.letdowns.slice(2)];
        faults.push(
          ...hidden
            .filter((g) => card.text.includes(g.player.name))
            .map((g) => `L10 ${g.player.name}`),
        );
      }
      if (card.id === "L4") {
        const weeks = [...`${card.title} ${card.text}`.matchAll(/week (\d+)/gi)].map((m) =>
          Number(m[1]),
        );
        faults.push(
          ...weeks.filter((week) => week !== card.data.worst.week).map((week) => `L4 week ${week}`),
        );
      }
    }
    expect(faults).toEqual([]);
  });

  it("never shows the game of the biggest upset or of the worst bad break as the closest game", () => {
    const byId = Object.fromEntries(wrapped.league.cards.map((card) => [card.id, card]));
    const [l4, l5, l6] = [byId.L4, byId.L5, byId.L6];
    if (l4?.id !== "L4" || l5?.id !== "L5" || l6?.id !== "L6")
      throw new Error("no L4, L5, or L6 card");
    const closest = `${l6.data.closest.week} ${l6.data.closest.winner.roster_id}`;
    expect(closest).not.toBe(`${l4.data.worst.week} ${l4.data.worst.opponent.roster_id}`);
    expect(closest).not.toBe(`${l5.data.biggest.week} ${l5.data.biggest.underdog.roster_id}`);
    expect([l6.data.closest.week, l6.data.closest.margin]).toEqual([13, 1.76]);
  });

  it("draws one bar per team on the bad breaks card and lights only the bar of the leader", () => {
    const card = wrapped.league.cards.find((each) => each.id === "L4")!;
    const { container } = renderCard(wrapped.league, card);
    const bars = [...container.querySelectorAll(".wr-league-bar")];
    expect(bars).toHaveLength(12);
    expect(bars.filter((bar) => bar.getAttribute("data-yours") === "true")).toHaveLength(1);
    expect(bars[0]!.getAttribute("data-yours")).toBe("true");
    const hero = container.querySelector('[data-block="hero"]')!.textContent;
    expect(hero).toContain("7");
    expect(hero).toContain("Woody's World");
    expect(hero).toContain("bad breaks, the most in the league");
    expect(bars.map((bar) => bar.querySelector(".wr-league-count")?.textContent)).toEqual([
      "7",
      "6",
      "6",
      "5",
      "5",
      "5",
      "4",
      "4",
      "3",
      "3",
      "3",
      "2",
    ]);
    const plot = container.querySelector('[data-block="visual"] .wr-league-plot')!;
    expect(plot.querySelector(".wr-league-avg-key")!.textContent).toBe("League average 4.42");
    expect(container.querySelector(".wr-league-key")).toBeNull();
    expect(container.textContent).not.toContain("%");
    expect(container.querySelector(".wr-label")!.textContent).toBe("Bad breaks");
  });

  it("shows the most upset wins against the most upset losses, with one mark per upset", () => {
    const card = wrapped.league.cards.find((each) => each.id === "L5")!;
    const { container } = renderCard(wrapped.league, card);
    const visual = container.querySelector('[data-block="visual"]')!;
    const groups = [...visual.querySelectorAll(".wr-marks")];
    const sides = [...container.querySelectorAll(".wr-vs-side")].map((side, index) => ({
      name: side.querySelector(".wr-vs-name")!.textContent,
      value: side.querySelector(".wr-vs-value")!.textContent,
      marks: groups[index]!.querySelectorAll("[data-mark]").length,
    }));
    expect(sides).toEqual([
      { name: "TOP HEAVY", value: "6", marks: 6 },
      { name: "Woody's World", value: "5", marks: 5 },
    ]);
    expect(container.querySelectorAll('[data-block="visual"]')).toHaveLength(1);
    expect(visual.querySelector(".wr-marks-key")!.textContent).toBe(
      "One bar per upset. Height: projection gap.",
    );
    expect(container.querySelector(".wr-label")!.textContent).toBe("Upsets");
    expect(container.querySelector(".wr-shot, img")).toBeNull();
  });

  it("gives the starter points of the most valuable player only under that player", () => {
    for (const deck of wrapped.managers) {
      const card = deck.cards.find((each) => each.id === "M12");
      if (card?.id !== "M12") continue;
      const { container, unmount } = renderCard(deck, card);
      const meta = container.querySelector(".wr-ph-meta")!.textContent ?? "";
      const mvp = card.data.ride.player_id === card.data.mvp.player_id;
      expect({ team: deck.team?.team, points: meta.includes("starter points") }).toEqual({
        team: deck.team?.team,
        points: mvp,
      });
      unmount();
    }
  });

  it("shows the title and the text of each card", () => {
    renderEach((node, card) => {
      expect(node.querySelector("h3")!.textContent).toBe(card.title);
      expect(node.querySelector(".wr-text")!.textContent).toBe(card.text);
    });
  });
});

describe("the last card of the league deck", () => {
  const last = wrapped.league.cards.at(-1)!;
  const renderLast = (yourTeam: number | null, openDeck: (rosterId: number) => void) =>
    render(
      <CardView
        card={last}
        deck={wrapped.league.cards}
        look={looksOf(wrapped.league.cards.map((each) => each.id)).at(-1)!}
        scope="Cornerstone League · 2025"
        team={null}
        avatars={{}}
        openDeck={openDeck}
        season={2025}
        yourTeam={yourTeam}
      />,
    );

  it("offers the deck of Your team", () => {
    const openDeck = mock((_rosterId: number) => {});
    renderLast(6, openDeck);
    fireEvent.click(screen.getByRole("button", { name: "Your 2025 Fantasy Season Wrapped" }));
    expect(openDeck).toHaveBeenCalledWith(6);
  });

  it("offers no deck with no Your team", () => {
    renderLast(null, () => {});
    expect(screen.queryByRole("button", { name: "Your 2025 Fantasy Season Wrapped" })).toBeNull();
  });
});
