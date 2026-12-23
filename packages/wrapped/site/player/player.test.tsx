import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, mock } from "bun:test";
import "@cpc/design/ui/sheet-jsdom";
import fixture from "../fixtures/cpc-2025.json";
import { wrappedSchema } from "../schema/wrapped";
import { WrappedPlayer } from "./player";

afterEach(cleanup);

const wrapped = wrappedSchema.parse(fixture);
async function wait(ms: number) {
  for (let spent = 0; spent < ms; spent += 25)
    await act(() => new Promise<void>((done) => setTimeout(done, 25)));
}

function play(deckKey: string, cardMs = 10_000) {
  const onClose = mock(() => {});
  const onDeck = mock((key: string) => key);
  render(
    <WrappedPlayer
      wrapped={wrapped}
      deckKey={deckKey}
      avatars={{}}
      yourTeam={null}
      cardMs={cardMs}
      onClose={onClose}
      onDeck={onDeck}
    />,
  );
  return { onClose, onDeck, dialog: screen.getByRole("dialog") };
}

const current = () => screen.getByRole("group", { name: /^Card \d+ of \d+$/ });
const title = () => within(current()).getByRole("heading", { level: 3 }).textContent;
const bars = () =>
  within(screen.getByRole("list", { name: "Cards" }))
    .getAllByRole("listitem")
    .map((bar) => bar.getAttribute("aria-label"));

function tap(side: "left" | "right") {
  const stage = screen.getByTestId("wrapped-stage");
  stage.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 700 }) as DOMRect;
  const clientX = side === "left" ? 100 : 300;
  fireEvent.pointerDown(stage, { pointerId: 1, button: 0, clientX, clientY: 300 });
  fireEvent.pointerUp(stage, { pointerId: 1, button: 0, clientX, clientY: 300 });
}

describe("WrappedPlayer", () => {
  it("names the league deck and shows one bar per card", () => {
    play("league");
    expect(screen.getByRole("dialog", { name: "Wrapped: Cornerstone League 2025" })).toBeTruthy();
    expect(bars()).toHaveLength(14);
    expect(bars()[0]).toBe("Card 1: now");
    expect(title()).toBe(wrapped.league.cards[0]!.title);
  });

  it("moves to the next card when the time of a card ends", async () => {
    play("league", 80);
    await wait(500);
    expect(current().getAttribute("aria-label")).toMatch(/^Card [3-9] of 14$/);
    expect(bars()[0]).toBe("Card 1: done");
  });

  it("goes to the next card on a tap of the right half, and back on a tap of the left half", () => {
    play("league");
    tap("right");
    tap("right");
    expect(current().getAttribute("aria-label")).toBe("Card 3 of 14");
    tap("left");
    expect(current().getAttribute("aria-label")).toBe("Card 2 of 14");
    expect(title()).toBe(wrapped.league.cards[1]!.title);
  });

  it("moves with the arrow keys", () => {
    const { dialog } = play("9");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(current().getAttribute("aria-label")).toBe("Card 2 of 14");
  });

  it("pauses the card while a press holds, and a held press moves no card", async () => {
    play("league", 300);
    const stage = screen.getByTestId("wrapped-stage");
    fireEvent.pointerDown(stage, { pointerId: 1, button: 0, clientX: 300, clientY: 300 });
    await wait(450);
    expect(screen.getByTestId("wrapped-player").getAttribute("data-paused")).toBe("true");
    expect(current().getAttribute("aria-label")).toBe("Card 1 of 14");
    fireEvent.pointerUp(stage, { pointerId: 1, button: 0, clientX: 300, clientY: 300 });
    expect(current().getAttribute("aria-label")).toBe("Card 1 of 14");
    expect(screen.getByTestId("wrapped-player").getAttribute("data-paused")).toBe("false");
  });

  it("closes on Esc", () => {
    const { dialog, onClose } = play("league");
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays on the last card when its time ends, and closes on the next tap", async () => {
    const { dialog, onClose } = play("league", 60);
    for (let card = 1; card < 14; card++) fireEvent.keyDown(dialog, { key: "ArrowRight" });
    await wait(200);
    expect(current().getAttribute("aria-label")).toBe("Card 14 of 14");
    expect(bars().at(-1)).toBe("Card 14: done");
    expect(onClose).not.toHaveBeenCalled();
    tap("right");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("plays the league deck for an unknown roster id", () => {
    play("99");
    expect(screen.getByRole("dialog", { name: "Wrapped: Cornerstone League 2025" })).toBeTruthy();
    expect(title()).toBe(wrapped.league.cards[0]!.title);
  });

  it("opens the deck of a manager from an award of the last league card", () => {
    const { dialog, onDeck } = play("league");
    for (let card = 1; card < 14; card++) fireEvent.keyDown(dialog, { key: "ArrowRight" });
    fireEvent.click(within(current()).getByRole("button", { name: /^Play the deck of Pukachu/ }));
    expect(onDeck).toHaveBeenCalledWith("1");
  });
});
