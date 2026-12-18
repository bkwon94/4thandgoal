import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, spyOn } from "bun:test";
import "@cpc/design/ui/sheet-jsdom";
import fixture from "../fixtures/cpc-2025.json";
import { wrappedSchema } from "../schema/wrapped";
import { WrappedPlayer } from "./player";

afterEach(cleanup);

beforeAll(() => {
  spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches: query.includes("prefers-reduced-motion: reduce"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
});

describe("WrappedPlayer with reduced motion", () => {
  it("marks the player so that a card fades and nothing moves", () => {
    render(
      <WrappedPlayer
        wrapped={wrappedSchema.parse(fixture)}
        deckKey="league"
        avatars={{}}
        yourTeam={null}
        onClose={() => {}}
        onDeck={() => {}}
      />,
    );
    expect(screen.getByTestId("wrapped-player").getAttribute("data-motion")).toBe("reduced");
  });
});
