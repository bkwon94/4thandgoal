import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import fixture from "../fixtures/cpc-2025.json";
import { looksOf } from "../player/deck-state";
import { type Card, type Deck, wrappedSchema } from "../schema/wrapped";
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

describe("CardView", () => {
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

  it("shows the title and the text of each card", () => {
    renderEach((node, card) => {
      expect(node.querySelector("h3")!.textContent).toBe(card.title);
      expect(node.querySelector(".wr-text")!.textContent).toBe(card.text);
    });
  });
});
