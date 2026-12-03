/**
 * Tests for the egg button of the top band, rendered from the board fixture that the API tests hold to the real answer.
 * Its badge is the count of eggs left to find, and a tap opens the egg board.
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { board, fakeEggsApi } from "../lib/fixtures/eggs-api";
import { EggButton, EggButtonScreen } from "./egg-button";

afterEach(cleanup);

/* The empty slot of the size of the button. It shows no egg and no name, so the hunt stays hidden until it starts. */
const EMPTY_SLOT = '<span aria-hidden="true" data-egg-slot="" class="size-touch flex-none"></span>';

describe("EggButton", () => {
  it("opens the egg board and names the count left in its badge", () => {
    render(<EggButton left={6} href="/eggs/" />);
    const link = screen.getByRole("link", { name: "Egg board, 6 eggs left to find" });
    expect(link.getAttribute("href")).toBe("/eggs/");
    expect(link.textContent).toBe("6");
  });

  it("shows no badge before the board loads, and still opens the egg board", () => {
    render(<EggButton left={null} href="/eggs/" />);
    const link = screen.getByRole("link", { name: "Egg board" });
    expect(link.getAttribute("href")).toBe("/eggs/");
    expect(link.textContent).toBe("");
  });

  it("names one egg left in the singular", () => {
    render(<EggButton left={1} href="/eggs/" />);
    expect(screen.getByRole("link", { name: "Egg board, 1 egg left to find" })).toBeTruthy();
  });
});

describe("EggButtonScreen", () => {
  it("reads the count left from the board of the API", async () => {
    render(<EggButtonScreen api={fakeEggsApi({ match: false })} href="/eggs/" />);
    const name = `Egg board, ${board.counts.left} egg left to find`;
    expect((await screen.findByRole("link", { name })).textContent).toBe(String(board.counts.left));
  });

  it("holds only an empty slot before the first drop", async () => {
    const api = fakeEggsApi({ match: false }, {}, { ...board, last_drop: null });
    const { container } = render(<EggButtonScreen api={api} href="/eggs/" />);
    await act(async () => {});
    expect(container.innerHTML).toBe(EMPTY_SLOT);
  });

  it("holds only an empty slot while the board loads, so the band does not move when the button fills it", () => {
    const { container } = render(
      <EggButtonScreen api={fakeEggsApi({ match: false })} href="/eggs/" />,
    );
    expect(container.innerHTML).toBe(EMPTY_SLOT);
  });
});
