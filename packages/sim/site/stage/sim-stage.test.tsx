import "@cpc/design/ui/sheet-jsdom";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import { weekSim } from "../fixtures/sim";
import { fakeWhatIfApi } from "../fixtures/what-if-api";
import { SimPage } from "../page/sim-page";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  cleanup();
  // WARNING: Framer Motion waits on one frame it asked for under the fake clock, so advance timers before real timers or the next test hangs.
  jest.advanceTimersByTime(100);
  jest.useRealTimers();
});

const YOU = 6;
const OPPONENT = "Maye d'force B with U";

const stage = () => screen.getByRole("region", { name: "Sim replay" });
const controls = () => within(stage()).getByRole("group", { name: "Replay controls" });
const tab = (name: string) => within(stage()).getByRole("radio", { name });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

async function wait(...holds: number[]) {
  for (const ms of holds) {
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  }
}

const games = () =>
  within(within(stage()).getByRole("list", { name: /^Week \d+ games$/ })).getAllByRole("listitem");

describe("Sim week 11", () => {
  it("plays the games with Bo Girds first and one median line, then the standings in the Race style", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    press("Sim week 11");
    expect(within(stage()).getByRole("radiogroup", { name: "Parts of the week" })).toBeTruthy();
    expect(tab("Games").getAttribute("aria-checked")).toBe("true");
    expect(tab("Standings").hasAttribute("disabled")).toBe(true);

    await wait(700, 1000);
    const rows = games();
    expect(rows).toHaveLength(6);
    expect(rows[0].textContent).toMatch(/^Bo Girds/);
    expect(rows[0].textContent).toContain(OPPONENT);
    expect(rows[0].textContent).toContain("100.2");
    expect(rows[0].textContent).toContain("140.7");
    const medians = within(stage()).getAllByText(/^Median /);
    expect(medians).toHaveLength(1);
    expect(medians[0].textContent).toBe("Median 101.6 · you were below");

    await wait(2400, 700);
    expect(tab("Standings").getAttribute("aria-checked")).toBe("true");
    const standings = within(within(stage()).getByRole("list", { name: "Standings" })).getAllByRole(
      "listitem",
    );
    expect(standings[0].textContent).toMatch(/^1–2·byes: /);
    expect(standings.at(-1)?.textContent).toBe("10–12·out of it");
    const full = standings.slice(1, -1);
    expect(full.map((row) => row.textContent?.match(/^\d+/)?.[0])).toEqual([
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
    ]);
    const you = full.find((row) => row.textContent?.includes("Bo Girds"));
    expect(you?.textContent).toContain("(Your team)");
    expect(you?.textContent).toContain("11-11");
    const avatars = [
      ...within(stage()).getByRole("list", { name: "Standings" }).querySelectorAll("[data-avatar]"),
    ];
    expect(avatars.map((avatar) => avatar.closest("li")?.textContent)).toEqual([you?.textContent]);

    fireEvent.click(tab("Games"));
    await wait(500);
    expect(tab("Games").getAttribute("aria-checked")).toBe("true");
    expect(games()[0].textContent).toMatch(/^Bo Girds/);
  });
});

describe("the step bar", () => {
  it("is a segmented control with one indicator, and a tap on a played step checks it (AT-25)", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    press("Sim week 11");
    const bar = within(stage()).getByRole("radiogroup", { name: "Parts of the week" });
    expect(bar.querySelectorAll('[role="presentation"]')).toHaveLength(1);
    fireEvent.click(within(controls()).getByRole("button", { name: "Skip" }));
    fireEvent.click(within(controls()).getByRole("button", { name: "Skip" }));
    await wait(16);
    expect(tab("Standings").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(tab("Games"));
    await wait(16);
    expect(tab("Games").getAttribute("aria-checked")).toBe("true");
    expect(tab("Standings").getAttribute("aria-checked")).toBe("false");
    expect(within(controls()).getByRole("button", { name: "Play" })).toBeTruthy();
  });
});

describe("Sim the season", () => {
  it("plays Season, Playoffs one round at a time, then Champion, with the controls in their own row", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    press("Sim the season");
    expect(document.documentElement.style.overflow).toBe("hidden");
    const screens = within(stage()).getByRole("radiogroup", { name: "Screens" });
    expect(
      within(screens)
        .getAllByRole("radio")
        .map((button) => button.textContent),
    ).toEqual(["Season", "Playoffs", "Champion"]);
    expect(tab("Playoffs").hasAttribute("disabled")).toBe(true);
    const body = within(stage()).getByTestId("stage-body");
    expect(body.contains(controls())).toBe(false);
    expect(
      body.compareDocumentPosition(controls()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(controls()).getByRole("button", { name: "Pause" })).toBeTruthy();
    expect(within(controls()).getByRole("button", { name: "Skip" })).toBeTruthy();
    expect(within(controls()).getByRole("button", { name: "Sim again" })).toBeTruthy();

    expect(within(stage()).getByText("After week 10")).toBeTruthy();
    await wait(900);
    expect(within(stage()).getByText("Week 11")).toBeTruthy();
    fireEvent.click(within(controls()).getByRole("button", { name: "Skip" }));
    await wait(0);
    expect(within(stage()).getByText("Playoff field set")).toBeTruthy();

    fireEvent.click(within(controls()).getByRole("button", { name: "Skip" }));
    await wait(0);
    expect(tab("Playoffs").getAttribute("aria-checked")).toBe("true");
    const rounds = () => within(stage()).getAllByRole("region", { name: /, week 1[5-7]$/ });
    expect(rounds().map((round) => round.getAttribute("aria-label"))).toEqual(["Round 1, week 15"]);
    await wait(1500, 2000);
    expect(rounds().map((round) => round.getAttribute("aria-label"))).toEqual([
      "Semifinal, week 16",
    ]);
    await wait(800, 2000);
    expect(rounds().map((round) => round.getAttribute("aria-label"))).toEqual(["Final, week 17"]);

    await wait(800, 2000);
    expect(tab("Champion").getAttribute("aria-checked")).toBe("true");
    expect(within(stage()).getByRole("heading", { name: "Lil Fridge" })).toBeTruthy();
    expect(
      within(stage()).getByText(/^Your team finished 8th at \d+-\d+ and missed the playoffs\.$/),
    ).toBeTruthy();
    expect(within(controls()).getByRole("button", { name: "Sim again" })).toBeTruthy();
    fireEvent.click(within(controls()).getByRole("button", { name: "Done" }));
    await wait(1000);
    expect(screen.queryByRole("region", { name: "Sim replay" })).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
  });
});

describe("the replay of a What-if", () => {
  it("plays a run where Bo Girds wins week 11 and beats the median, for each pick", async () => {
    const api = fakeWhatIfApi();
    for (const random of [0, 0.5, 0.9999]) {
      render(<SimPage sim={weekSim} you={YOU} whatIf={api} random={() => random} />);
      const card = screen.getByRole("article", { name: /^Week 11 vs / });
      fireEvent.click(
        within(within(card).getByRole("group", { name: "Results" })).getByRole("button", {
          name: /^Win and beat the median/,
        }),
      );
      await wait(0);
      await wait(400);
      press("Sim week 11");
      fireEvent.click(within(controls()).getByRole("button", { name: "Skip" }));
      await wait(0);
      fireEvent.click(tab("Games"));
      const [mine] = games();
      const [you, them] = [...mine.querySelectorAll("[data-score]")].map((score) =>
        Number(score.textContent),
      );
      expect(mine.textContent).toMatch(/^Bo Girds/);
      expect(mine.textContent).toContain(OPPONENT);
      expect(mine.textContent).toContain("Bo Girds wins.");
      expect(you).toBeGreaterThan(them);
      expect(within(stage()).getByText(/^Median \d+\.\d · you were above$/)).toBeTruthy();
      cleanup();
    }
  });

  it("plays a loss of Bo Girds in run 0 of the file with no set result", async () => {
    render(<SimPage sim={weekSim} you={YOU} random={() => 0} />);
    press("Sim week 11");
    fireEvent.click(within(controls()).getByRole("button", { name: "Skip" }));
    await wait(0);
    fireEvent.click(tab("Games"));
    expect(games()[0].textContent).toContain(`${OPPONENT} wins.`);
  });
});
