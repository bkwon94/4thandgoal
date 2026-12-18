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

describe("CardView", () => {
  it("shows no table of more than 4 rows on any card of any deck", () => {
    expect(MAX_ROWS).toBe(4);
    renderEach((node, id) => {
      for (const table of node.querySelectorAll(".wr-rows, .wr-ladder, .wr-gaps, .wr-key")) {
        expect({ id, rows: table.children.length <= MAX_ROWS }).toEqual({ id, rows: true });
      }
    });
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
