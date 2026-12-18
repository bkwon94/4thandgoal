import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import fixture from "../fixtures/cpc-2025.json";
import { looksOf } from "../player/deck-state";
import { wrappedSchema } from "../schema/wrapped";
import { CardView } from "./card-view";
import { MAX_ROWS, collapseOf } from "./parts";

afterEach(cleanup);

const wrapped = wrappedSchema.parse(fixture);
const decks = [wrapped.league, ...wrapped.managers];

function renderEach(check: (node: HTMLElement, id: string) => void) {
  for (const deck of decks) {
    const looks = looksOf(deck.cards.map((card) => card.id));
    deck.cards.forEach((card, index) => {
      const { container, unmount } = render(
        <CardView
          card={card}
          look={looks[index]!}
          number={index + 1}
          scope="Cornerstone League · 2025"
          team={deck.team}
          avatars={{}}
          openDeck={() => {}}
          yourTeam={null}
        />,
      );
      check(container, card.id);
      unmount();
    });
  }
}

function renderCard(deck: (typeof decks)[number], card: (typeof decks)[number]["cards"][number]) {
  const index = deck.cards.indexOf(card);
  return render(
    <CardView
      card={card}
      look={looksOf(deck.cards.map((each) => each.id))[index]!}
      number={index + 1}
      scope="Cornerstone League · 2025"
      team={deck.team}
      avatars={{}}
      openDeck={() => {}}
      yourTeam={null}
    />,
  );
}

describe("CardView", () => {
  it("shows no table of more than 4 rows on any card of any deck", () => {
    expect(MAX_ROWS).toBe(4);
    renderEach((node, id) => {
      for (const table of node.querySelectorAll(
        ".wr-rows, .wr-ladder, .wr-gaps, .wr-key, .wr-awards",
      )) {
        expect({ id, rows: table.children.length <= MAX_ROWS }).toEqual({ id, rows: true });
      }
    });
  });

  it("names each manager and title on the awards card, one page of 4 at a time", () => {
    const card = wrapped.league.cards.find((each) => each.id === "L13");
    if (card?.id !== "L13") throw new Error("no L13 card");
    const { container } = renderCard(wrapped.league, card);
    const pages = [...container.querySelectorAll(".wr-awards")];
    const names = pages.flatMap((page) =>
      [...page.querySelectorAll(".wr-award-team")].map((name) => name.textContent),
    );
    expect(names.toSorted()).toEqual(card.data.map((award) => award.team.team).toSorted());
    expect(pages.filter((page) => page.getAttribute("data-shown") === "true")).toHaveLength(1);
  });

  it("draws the stat of each title against each team of the league", () => {
    for (const deck of wrapped.managers) {
      const card = deck.cards.find((each) => each.id === "M14");
      if (card?.id !== "M14") throw new Error("no M14 card");
      const { container, unmount } = renderCard(deck, card);
      const bars = [...container.querySelectorAll(".wr-league-bar")];
      expect(bars).toHaveLength(card.data.league.length);
      expect(bars.filter((bar) => bar.getAttribute("data-yours") === "true")).toHaveLength(1);
      expect(container.querySelector(".wr-league-average")).not.toBeNull();
      unmount();
    }
  });

  it("draws the collapse from the win chance at each kickoff, then the final at 0", () => {
    const deck = decks.find((each) =>
      each.cards.some((card) => card.id === "M6" && collapseOf(card.data.breaks) !== null),
    )!;
    const index = deck.cards.findIndex((card) => card.id === "M6");
    const card = deck.cards[index]!;
    if (card.id !== "M6") throw new Error("no M6 card");
    const brk = collapseOf(card.data.breaks)!;
    const { container } = render(
      <CardView
        card={card}
        look={looksOf(deck.cards.map((each) => each.id))[index]!}
        number={index + 1}
        scope="scope"
        team={deck.team}
        avatars={{}}
        openDeck={() => {}}
        yourTeam={null}
      />,
    );
    const points = [...container.querySelectorAll(".wr-chance circle.wr-pt")];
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

  it("titles each card with its text, in order, letter by letter", () => {
    renderEach((node) => {
      const heading = node.querySelector("h3")!;
      expect(heading.textContent).toBe(heading.getAttribute("aria-label") ?? "");
    });
  });
});
