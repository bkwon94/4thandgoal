import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, jest, spyOn } from "bun:test";
import { weekSim } from "../fixtures/sim";
import { SimPage } from "../page/sim-page";
import { replaySeason } from "../replay/season";
import { Standings } from "./standings";
import { stepsOf } from "./steps";

const matchMediaStub = (query: string) =>
  ({
    // WARNING: Framer Motion queries "(prefers-reduced-motion)" with no value, so the stub must match the bare feature name, not the full query.
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

beforeEach(() => {
  spyOn(globalThis, "matchMedia").mockImplementation(matchMediaStub);
  jest.useFakeTimers();
});

afterEach(() => {
  cleanup();
  // WARNING: Framer Motion waits on one frame it asked for under the fake clock, so advance timers before real timers or the next test hangs.
  jest.advanceTimersByTime(100);
  jest.useRealTimers();
});

const YOU = 6;

// WARNING: Framer Motion uses happy-dom Element.animate as a Web Animation, so no inline middle value shows unless animate is deleted first.
const animate = Element.prototype.animate;
beforeEach(() => {
  // @ts-expect-error Framer Motion checks for an own property, so only a delete hides it.
  delete Element.prototype.animate;
});
afterEach(() => {
  Element.prototype.animate = animate;
});

function expectNoMovement(box: HTMLElement) {
  for (const element of [box, ...box.querySelectorAll<HTMLElement>("*")]) {
    expect(element.style.transform ?? "").not.toMatch(/translate|scale|rotate/);
  }
}

async function playChecked(ms: number, box: () => HTMLElement) {
  for (const hold of [16, Math.max(0, ms / 2 - 16), ms / 2]) {
    await act(async () => {
      jest.advanceTimersByTime(hold);
    });
    expectNoMovement(box());
  }
}

const stage = () => screen.getByRole("region", { name: "Sim replay" });

describe("the replay of the sim page with reduced motion", () => {
  it("plays Season, Playoffs, and Champion, and moves nothing", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    fireEvent.click(screen.getByRole("button", { name: "Sim the season" }));
    const steps = stepsOf(replaySeason({ ...weekSim, sample: [weekSim.sample[0]] }, 0), "season");
    const seen = new Set<string>();
    for (const step of steps) {
      seen.add(within(stage()).getByRole("radio", { checked: true }).textContent ?? "");
      await playChecked(Math.max(step.ms, 100), stage);
    }
    expect([...seen]).toEqual(["Season", "Playoffs", "Champion"]);
    expect(within(stage()).getByRole("heading", { name: "Lil Fridge" })).toBeTruthy();
  });

  it("plays Games, then Standings of week 11, and moves nothing", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    fireEvent.click(screen.getByRole("button", { name: "Sim week 11" }));
    await playChecked(700, stage);
    await playChecked(3400, stage);
    await playChecked(1000, stage);
    expect(within(stage()).getByRole("radio", { checked: true }).textContent).toBe("Standings");
    expect(within(stage()).getByRole("list", { name: "Standings" })).toBeTruthy();
  });
});

function shownOpacity(element: Element | null): number {
  let shown = 1;
  for (let at = element; at !== null; at = at.parentElement) {
    const own = (at as HTMLElement).style?.opacity;
    if (own) shown *= Number(own);
  }
  return shown;
}

async function framesOf<T>(ms: number, read: () => T): Promise<T[]> {
  const out: T[] = [read()];
  for (let t = 0; t < ms; t += 16) {
    await act(async () => {
      jest.advanceTimersByTime(16);
    });
    out.push(read());
  }
  return out;
}

describe("each change under reduced motion is a fade", () => {
  it("shows a new order of the standings only through a fade, never at its new place at full opacity", async () => {
    const season = replaySeason({ ...weekSim, sample: [weekSim.sample[0]] }, 0);
    const orderOf = (rows: { roster_id: number }[]) => rows.map((r) => r.roster_id).join(",");
    const all = [season.start, ...season.weeks.map((w) => w.standings)];
    const at = all.findIndex((rows, i) => i > 0 && orderOf(rows) !== orderOf(all[i - 1]));
    expect(at).toBeGreaterThan(0);
    const [before, after] = [all[at - 1], all[at]];
    const props = {
      marks: null,
      week: null,
      spots: season.seeds.length,
      byes: season.byes,
      yourTeam: YOU,
      avatars: {},
      off: true,
      cut: false,
    };
    const { container, rerender } = render(<Standings rows={before} {...props} />);
    const orderShown = (list: Element) =>
      [...list.querySelectorAll("li[data-roster]")]
        .map((li) => li.getAttribute("data-roster"))
        .join(",");
    const old = orderShown(container.querySelector('ol[aria-label="Standings"]')!);
    rerender(<Standings rows={after} {...props} />);
    const frames = await framesOf(1000, () =>
      [...container.querySelectorAll('ol[aria-label="Standings"]')].map((list) => ({
        order: orderShown(list),
        opacity: shownOpacity(list),
      })),
    );
    const shown = frames.flat().filter((list) => list.order !== old);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown[0].opacity).toBeLessThan(1);
    expect(shown.some((list) => list.opacity > 0 && list.opacity < 1)).toBe(true);
    expect(shown.at(-1)!.opacity).toBe(1);
  });

  it("swaps Skip for Done through a fade at the end, with no control that jumps to a new place", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    fireEvent.click(screen.getByRole("button", { name: "Sim the season" }));
    const skip = within(stage()).getByRole("button", { name: "Skip" });
    for (
      let i = 0;
      i < 40 && within(stage()).queryByRole("button", { name: "Skip" }) !== null;
      i += 1
    ) {
      await act(async () => {
        fireEvent.click(within(stage()).getByRole("button", { name: "Skip" }));
        jest.advanceTimersByTime(16);
      });
    }
    const frames = await framesOf(1000, () => {
      const done = within(stage()).queryByRole("button", { name: "Done" });
      return done === null ? null : { same: done === skip, opacity: shownOpacity(done) };
    });
    const shown = frames.filter((f) => f !== null);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.every((f) => !f.same)).toBe(true);
    expect(shown[0].opacity).toBeLessThan(1);
    expect(shown.at(-1)!.opacity).toBe(1);
  });

  it("fades the Playoffs tab from off to on, with no step from 0.4 to 1", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    fireEvent.click(screen.getByRole("button", { name: "Sim the season" }));
    const tab = () => within(stage()).getByRole("radio", { name: "Playoffs" });
    for (let i = 0; i < 40 && tab().getAttribute("aria-checked") !== "true"; i += 1) {
      await act(async () => {
        fireEvent.click(within(stage()).getByRole("button", { name: "Skip" }));
        jest.advanceTimersByTime(16);
      });
    }
    const frames = await framesOf(600, () => Number(tab().style.opacity || "NaN"));
    expect(frames.some((o) => o > 0.4 && o < 1)).toBe(true);
    expect(frames.at(-1)).toBe(1);
  });
});
