import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import type { Manager } from "../schema/manager-types";
import { managers as fixture } from "../fixtures/managers";
import { ManagerHero } from "./manager-hero";
import { Roster } from "./roster";

// WARNING: happy-dom IntersectionObserver never reports an entry, so these tests delete it to make Framer Motion reveals play on mount.
const observer = globalThis.IntersectionObserver;
beforeEach(() => {
  Reflect.deleteProperty(globalThis, "IntersectionObserver");
});
afterEach(() => {
  cleanup();
  globalThis.IntersectionObserver = observer;
});

function managerOf(odds: Manager["odds"]): Manager {
  const entry = fixture.managers[0] as Manager;
  return { ...entry, standing: 1, rank: 2, movement: 0, odds, odds_change: odds ? 0 : null };
}

function numbers(): HTMLElement[] {
  const group = screen.getByRole("group", { name: "Hero Numbers" });
  return [...group.children].map((tile) => tile.children[1] as HTMLElement);
}

describe("Manager page motion", () => {
  it("counts the odds up once and ends at the final percent", async () => {
    render(
      <ManagerHero
        manager={managerOf({ playoff: 63, bye: 20, seed: 3, status: "open" })}
        avatar="avatars/1.jpg"
        teams={12}
        through={9}
      />,
    );
    const odds = numbers()[0];
    await waitFor(() => expect(Number.parseInt(odds.textContent!)).toBeLessThan(63), {
      timeout: 1000,
    });
    await waitFor(() => expect(odds.textContent).toBe("63%"), { timeout: 1000 });
    await new Promise((done) => setTimeout(done, 100));
    expect(odds.textContent).toBe("63%");
  });

  it("shows the dash at once with no odds", () => {
    render(<ManagerHero manager={managerOf(null)} avatar="avatars/1.jpg" teams={12} through={9} />);
    expect(numbers()[0].textContent).toBe("—");
  });

  it("settles the grade letter at rest", async () => {
    render(<ManagerHero manager={managerOf(null)} avatar="avatars/1.jpg" teams={12} through={9} />);
    const letter = screen.getByRole("button", { name: /^Grade D/ });
    await waitFor(() => expect(letter.closest("[data-reveal]")).not.toBeNull());
    await waitFor(
      () => expect((letter.closest("[data-reveal]") as HTMLElement).style.opacity).toBe("1"),
      { timeout: 1000 },
    );
  });

  it("enters the four slot tiles, each in its own reveal", async () => {
    render(<Roster manager={managerOf(null)} teams={12} />);
    const lines = within(screen.getByRole("list", { name: "Slot Ranks" })).getAllByRole("listitem");
    expect(lines).toHaveLength(4);
    for (const line of lines) expect(line.querySelector("[data-reveal]")).not.toBeNull();
    await waitFor(
      () =>
        lines.forEach((line) =>
          expect((line.querySelector("[data-reveal]") as HTMLElement).style.opacity).toBe("1"),
        ),
      { timeout: 1000 },
    );
  });
});
