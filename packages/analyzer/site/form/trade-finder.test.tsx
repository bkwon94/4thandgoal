import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import "@cpc/design/ui/sheet-jsdom";
import { apiTarget, findResponse as fixtureJson } from "../lib/fixtures/api";
import type { FindResponse, FinderTrade, NearIdea } from "../lib/analyze-types";
import type { Team } from "../lib/api";
import { fakeClock } from "../lib/fake-clock";
import { TradeFinder } from "./trade-finder";

const fixture = fixtureJson as FindResponse;
const EMPTY_LINE = "The search found no trade that works for both teams.";
const LETTER = /(?:^|\s)[A-F][+-]?(?=[\s.,]|$)/;

const TEAMS: Team[] = Array.from({ length: 12 }, (_, i) => ({
  roster_id: i + 1,
  team: i === 1 ? "All You Need Is Love" : i === 2 ? "Lil Fridge" : `Team ${i + 1}`,
  manager: `Manager ${i + 1}`,
  avatar: null,
  players: [],
}));

const fetchStub = mock();
const onUnauthorized = mock();
const onOpen = mock();
const onRostersStale = mock();
const onAsker = mock();

function answer(status: number, body: unknown = {}, headers: Record<string, string> = {}) {
  fetchStub.mockResolvedValueOnce(new Response(JSON.stringify(body), { status, headers }));
}

type Player = FinderTrade["sides"][number]["gives"][number];
const PLAYERS: Record<string, Player> = Object.fromEntries(
  [...fixture.trades, ...fixture.near]
    .flatMap((trade) => trade.sides.flatMap((side) => side.gives))
    .map(({ to: _to, ...player }) => [player.name, player]),
);
PLAYERS["Kenneth Walker III"] = {
  player_id: "8151",
  name: "Kenneth Walker III",
  position: "RB",
  nfl_team: "SEA",
  headshot: "https://sleepercdn.com/content/nfl/players/8151.jpg",
  season_rank: "RB8",
  recent_rank: null,
};
const ASKER = fixture.trade_pair.asker;
const PARTNER = { roster_id: 10, team: "behold the lamb" };

function offerOf(
  give: string[],
  get: string[],
  [giveValue, getValue]: [number | null, number | null],
) {
  const gives = give.map((name) => PLAYERS[name]);
  const gets = get.map((name) => PLAYERS[name]);
  return {
    offer_id: `2:${gives.map((p) => p.player_id).join("+")}-10:${gets.map((p) => p.player_id).join("+")}`,
    sides: [
      {
        ...ASKER,
        gives: gives.map((p) => ({ ...p, to: 10 })),
        gets: gets.map((p) => ({ ...p, from: 10 })),
      },
      {
        ...PARTNER,
        gives: gets.map((p) => ({ ...p, to: 2 })),
        gets: gives.map((p) => ({ ...p, from: 2 })),
      },
    ],
    totals: [
      { roster_id: 2, trade_value: giveValue },
      { roster_id: 10, trade_value: getValue },
    ],
  };
}

function pickOf(
  give: string[],
  get: string[],
  totals: [number | null, number | null],
): FinderTrade {
  const { lean, case: text, bullets, fact_lines } = fixture.trades[0];
  return { ...offerOf(give, get, totals), lean, case: text, bullets, fact_lines };
}

function nearOf(give: string[], get: string[], reason: string): NearIdea {
  return { ...offerOf(give, get, [30, 28]), reason };
}

const ONE_FOR_ONE = pickOf(["Tre Tucker"], ["Emeka Egbuka"], [24.5, 22.0]);
const TWO_FOR_ONE = pickOf(["Tre Tucker", "Colston Loveland"], ["Emeka Egbuka"], [26.5, 25.0]);
const THREE_FOR_TWO = pickOf(
  ["Kenneth Walker III", "Tre Tucker", "Colston Loveland"],
  ["Emeka Egbuka", "Roschon Johnson"],
  [62.5, 68.0],
);
const FIVE: FindResponse = {
  ...fixture,
  trades: [
    ONE_FOR_ONE,
    TWO_FOR_ONE,
    THREE_FOR_TWO,
    pickOf(["Colston Loveland"], ["Germie Bernard"], [10.0, 10.2]),
    pickOf(["Kenneth Walker III"], ["Emeka Egbuka"], [40.0, 30.0]),
  ],
  near: [
    nearOf(["Tre Tucker"], ["Germie Bernard"], "The other lineup gets worse."),
    nearOf(["Colston Loveland"], ["Roschon Johnson"], "Your lineup gets no better."),
    nearOf(
      ["Kenneth Walker III", "Tre Tucker"],
      ["Emeka Egbuka"],
      "You give much more than you get.",
    ),
  ],
};

const line = (part: unknown) => new TextEncoder().encode(`data: ${JSON.stringify(part)}\n\n`);
const step = (text: string, live: boolean) => ({ type: "data-step", data: { line: text, live } });
const team = (rosterId: number) => ({ type: "data-team", data: { roster_id: rosterId } });
const done = (doc: unknown) => ({ type: "data-answer", data: { kind: "find", document: doc } });
const trade = (index: number, most: number, item: unknown) => ({
  type: "data-trade",
  data: { index, most, trade: item },
});
const tradesCount = (count: number) => ({ type: "data-trades-count", data: { count } });
const tradesDone = { type: "data-trades-done", data: {} };
const named = (name: string, last: string) => ({ name, last });
const shortlist = (
  ...trades: { gives: { name: string; last: string }[]; gets: { name: string; last: string }[] }[]
) => ({
  type: "data-shortlist",
  data: { trades: trades.map((item, i) => ({ offer_id: `offer-${i}`, ...item })) },
});
const SHORT_A = { gives: [named("Tre Tucker", "Tucker")], gets: [named("Emeka Egbuka", "Egbuka")] };
const SHORT_B = {
  gives: [named("Zay Flowers", "Flowers")],
  gets: [named("Tony Pollard", "Pollard")],
};
const LONG = {
  gives: [named("Kenneth Walker III", "Walker")],
  gets: [
    named("Trey Lawrence", "Lawrence"),
    named("Tony Pollard", "Pollard"),
    named("Rondale Moore", "Moore"),
  ],
};

let clock: ReturnType<typeof fakeClock> | null = null;
function fixedClock() {
  clock = fakeClock();
}
async function firstFourSteps(stream: ReturnType<typeof heldStream>) {
  await stream.send(
    step("Reading 11 teams", true),
    step("Read 11 teams", false),
    step("Matching trade value", true),
    step("Matched 4,667 trades by trade value", false),
    step("Checking 4,667 trades for fairness", true),
    step("Checked 4,667 trades for fairness", false),
    step("Checking 77 against both lineups", true),
    step("Made a shortlist of 9", false),
  );
  await tick(6000);
}
// WARNING: React starts the next timer only after each act ends, so one big clock advance skips timers; advance 1 ms per act.
async function tick(ms: number) {
  for (let left = ms; left > 0; left -= 1) {
    await act(async () => {
      clock!.advance(1);
    });
  }
}

function heldStream() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) });
  fetchStub.mockResolvedValueOnce(
    new Response(body, { headers: { "content-type": "text/event-stream" } }),
  );
  return {
    send: async (...parts: unknown[]) => {
      await act(async () => {
        for (const part of parts) controller.enqueue(line(part));
        // WARNING: The fake clock leaves setImmediate real, so the stream reads land; a setTimeout wait here hangs under the fixed clock.
        await new Promise((resolve) => setImmediate(resolve));
        await new Promise((resolve) => setImmediate(resolve));
      });
    },
    end: () => controller.close(),
  };
}

function streamOf(doc: unknown) {
  const parts = [
    step("Reading 11 teams", true),
    team(1),
    step("Read 11 teams", false),
    step("Matching trade value", true),
    step("Matched 4,667 trades by trade value", false),
    step("Checking 4,667 trades for fairness", true),
    step("Checked 4,667 trades for fairness", false),
    step("Checking 77 against both lineups", true),
    step("Made a shortlist of 9", false),
    step("Picking the best 5", true),
    step("Picked the best 3", false),
    done(doc),
  ];
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const part of parts) controller.enqueue(line(part));
      controller.close();
    },
  });
  fetchStub.mockResolvedValueOnce(
    new Response(body, { headers: { "content-type": "text/event-stream" } }),
  );
}

function stageLine(): string {
  const texts = document.querySelectorAll(".t-think-text");
  return texts[texts.length - 1]?.textContent ?? "";
}

function litTeams(): number[] {
  return [...document.querySelectorAll<HTMLElement>("[data-team-read]")]
    .filter((el) => el.dataset.lit === "true")
    .map((el) => Number(el.dataset.teamRead));
}

const partnerButton = () => screen.getByRole("button", { name: /Trade with/ });
const findButton = () => screen.getByRole("button", { name: "Find a Trade" }) as HTMLButtonElement;
const cards = () => screen.queryAllByRole("article");

async function partnerRows() {
  fireEvent.click(partnerButton());
  return within(await screen.findByRole("list", { name: "Partners" })).getAllByRole("button");
}

async function pickPartner(name: RegExp) {
  const rows = await partnerRows();
  fireEvent.click(rows.find((row) => name.test(row.textContent ?? "")) as HTMLElement);
  await waitFor(() => expect(screen.queryByRole("list", { name: "Partners" })).toBeNull());
}

async function findWithPartner() {
  await pickPartner(/Lil Fridge/);
  fireEvent.click(findButton());
}

function find() {
  fireEvent.click(findButton());
}

beforeEach(() => {
  fetchStub.mockReset();
  onUnauthorized.mockReset();
  onOpen.mockReset();
  onRostersStale.mockReset();
  onAsker.mockReset();
  spyOn(globalThis, "fetch").mockImplementation(fetchStub as unknown as typeof fetch);
  render(
    <TradeFinder
      teams={TEAMS}
      target={apiTarget}
      asker={2}
      onAsker={onAsker}
      passphrase="localtest"
      onUnauthorized={onUnauthorized}
      onRostersStale={onRostersStale}
      onOpen={onOpen}
    />,
  );
});

afterEach(() => {
  cleanup();
  clock = null;
});

describe("TradeFinder", () => {
  it("shows the wait in the stage lines, one real step at a time, each line held until the next step", async () => {
    fixedClock();
    const stream = heldStream();
    find();
    await stream.send(step("Reading 11 teams", true));
    expect(stageLine()).toBe("1 of 5 · Reading 11 teams");
    await stream.send(step("Read 11 teams", false));
    await tick(5000);
    expect(stageLine()).toBe("1 of 5 · Reading 11 teams");
    await stream.send(step("Matching trade value", true));
    expect(stageLine()).toBe("2 of 5 · Matching trade value");
    await stream.send(
      step("Matched 4,667 trades by trade value", false),
      step("Checking 4,667 trades for fairness", true),
      step("Checked 4,667 trades for fairness", false),
      step("Checking 77 against both lineups", true),
    );
    await tick(3000);
    expect(stageLine()).toBe("4 of 5 · Checking 77 against both lineups");
    expect(screen.getByRole("status").textContent).toBe(
      "4 of 5 · Checking 77 against both lineups",
    );
    expect(screen.queryByText(/chart/i)).toBeNull();
  });

  it("holds each step line at least 1.5 s, even when the steps end faster", async () => {
    fixedClock();
    const stream = heldStream();
    find();
    await stream.send(
      step("Reading 11 teams", true),
      step("Read 11 teams", false),
      step("Matching trade value", true),
      step("Matched 4,667 trades by trade value", false),
      step("Checking 4,667 trades for fairness", true),
      step("Checked 4,667 trades for fairness", false),
      step("Checking 77 against both lineups", true),
    );
    expect(stageLine()).toBe("1 of 5 · Reading 11 teams");
    await tick(1499);
    expect(stageLine()).toBe("1 of 5 · Reading 11 teams");
    await tick(1);
    expect(stageLine()).toBe("2 of 5 · Matching trade value");
    await tick(1499);
    expect(stageLine()).toBe("2 of 5 · Matching trade value");
    await tick(1);
    expect(stageLine()).toBe("3 of 5 · Checking 4,667 trades for fairness");
    await tick(1500);
    expect(stageLine()).toBe("4 of 5 · Checking 77 against both lineups");
    await tick(10_000);
    expect(stageLine()).toBe("4 of 5 · Checking 77 against both lineups");
    await stream.send(step("Made a shortlist of 9", false), step("Picking the best 5", true));
    expect(stageLine()).toBe("5 of 5 · Picking the best 5");
  });

  it("names one Shortlist trade at a time on step 5, the first 1.5 s after the step line, then each held about 3 s, and loops", async () => {
    fixedClock();
    const stream = heldStream();
    find();
    await firstFourSteps(stream);
    await stream.send(shortlist(SHORT_A, LONG, SHORT_B), step("Picking the best 5", true));
    expect(stageLine()).toBe("5 of 5 · Picking the best 5");
    await tick(1499);
    expect(stageLine()).toBe("5 of 5 · Picking the best 5");
    await tick(1);
    expect(stageLine()).toBe("Weighing Tre Tucker for Emeka Egbuka");
    await tick(2999);
    expect(stageLine()).toBe("Weighing Tre Tucker for Emeka Egbuka");
    await tick(1);
    expect(stageLine()).toBe("Weighing Walker for Lawrence, Pollard, Moore");
    await tick(3000);
    expect(stageLine()).toBe("Weighing Zay Flowers for Tony Pollard");
    await tick(3000);
    expect(stageLine()).toBe("Weighing Tre Tucker for Emeka Egbuka");
    expect(screen.getByRole("status").textContent).toBe("Weighing Tre Tucker for Emeka Egbuka");
    const hero = screen.getByRole("region", { name: "Finding Trades" });
    expect(hero.textContent).not.toMatch(/\b(?:jev|advisor|finder|front door|lock|rival|brian)\b/i);
    expect(hero.textContent).not.toMatch(/\b(?:seconds?|minutes?)\b/i);
  });

  it("shows at least 3 trade lines before the first card of a pick of 15 s, with the step times of a real press", async () => {
    fixedClock();
    const stream = heldStream();
    find();
    const shown: [number, string][] = [];
    let now = 0;
    const record = () => {
      const text = stageLine();
      if (shown.at(-1)?.[1] !== text) shown.push([now, text]);
    };
    const until = async (ms: number) => {
      while (now < ms) {
        await tick(100);
        now += 100;
        record();
      }
    };
    await stream.send(step("Reading 11 teams", true));
    record();
    await until(2900);
    await stream.send(step("Read 11 teams", false), step("Matching trade value", true));
    record();
    await until(3000);
    await stream.send(
      step("Matched 4,667 trades by trade value", false),
      step("Checking 4,667 trades for fairness", true),
    );
    await until(3200);
    await stream.send(
      step("Checked 4,667 trades for fairness", false),
      step("Checking 77 against both lineups", true),
    );
    await until(5000);
    await stream.send(
      step("Made a shortlist of 9", false),
      shortlist(SHORT_A, LONG, SHORT_B),
      step("Picking the best 5", true),
    );
    await until(20_000);
    await stream.send(trade(0, 3, FIVE.trades[0]));
    record();
    expect(shown.slice(0, 5)).toEqual([
      [0, "1 of 5 · Reading 11 teams"],
      [2900, "2 of 5 · Matching trade value"],
      [4400, "3 of 5 · Checking 4,667 trades for fairness"],
      [5900, "4 of 5 · Checking 77 against both lineups"],
      [7400, "5 of 5 · Picking the best 5"],
    ]);
    const weighed = shown.filter(([at, text]) => at < 20_000 && text.startsWith("Weighing "));
    expect(weighed.length).toBeGreaterThanOrEqual(3);
    expect(weighed.map(([at]) => at)).toEqual([8900, 11_900, 14_900, 17_900]);
    expect(cards()).toHaveLength(1);
    expect(stageLine()).toBe("5 of 5 · Picking the best 5");
  });

  it("stops the step 5 lines when the first card shows", async () => {
    fixedClock();
    const stream = heldStream();
    find();
    await firstFourSteps(stream);
    await stream.send(shortlist(SHORT_A, SHORT_B), step("Picking the best 5", true));
    await tick(1500);
    expect(stageLine()).toBe("Weighing Tre Tucker for Emeka Egbuka");
    await stream.send(trade(0, 5, FIVE.trades[0]));
    expect(stageLine()).toBe("5 of 5 · Picking the best 5");
    await tick(12_000);
    expect(stageLine()).toBe("5 of 5 · Picking the best 5");
  });

  it("keeps the step 5 line when the stream sends no Shortlist", async () => {
    fixedClock();
    const stream = heldStream();
    find();
    await firstFourSteps(stream);
    await stream.send(step("Picking the best 5", true));
    await tick(12_000);
    expect(stageLine()).toBe("5 of 5 · Picking the best 5");
  });

  it("shows the wait in the hero of the grade wait, with the same title level and the mesh", async () => {
    heldStream();
    find();
    const hero = (await screen.findByRole("region", { name: "Finding Trades" })) as HTMLElement;
    expect(within(hero).getByRole("heading", { level: 2, name: "Finding Trades" })).toBeTruthy();
    expect(hero.textContent).not.toMatch(/This can take/);
    expect(hero.textContent).not.toMatch(/\d+\s*(?:s|sec|secs|seconds?|min|mins|minutes?)\b/i);
    expect(hero.textContent).not.toMatch(/\b(?:seconds?|minutes?)\b/i);
    expect(hero.querySelector('[aria-busy="true"]')).toBeTruthy();
    expect(hero.querySelector(".t-think")).toBeTruthy();
  });

  it("lights the avatar of each team as the stream reports it read, in the order of the stream", async () => {
    const stream = heldStream();
    find();
    await stream.send(step("Reading 11 teams", true));
    expect(document.querySelectorAll("[data-team-read]")).toHaveLength(11);
    expect(litTeams()).toEqual([]);
    await stream.send(team(7));
    expect(litTeams()).toEqual([7]);
    await stream.send(team(3), team(12));
    expect(litTeams().sort((a, b) => a - b)).toEqual([3, 7, 12]);
  });

  it("shows only the picked partner in the wait", async () => {
    const stream = heldStream();
    await findWithPartner();
    await stream.send(step("Reading their roster", true), team(3));
    expect(
      [...document.querySelectorAll<HTMLElement>("[data-team-read]")].map(
        (el) => el.dataset.teamRead,
      ),
    ).toEqual(["3"]);
    expect(litTeams()).toEqual([3]);
  });

  it("tells the form that a search runs, and that it ended", async () => {
    const onFindingChange = mock();
    cleanup();
    const stream = heldStream();
    render(
      <TradeFinder
        teams={TEAMS}
        target={apiTarget}
        asker={2}
        onAsker={onAsker}
        passphrase="localtest"
        onUnauthorized={onUnauthorized}
        onOpen={onOpen}
        onFindingChange={onFindingChange}
      />,
    );
    find();
    await waitFor(() => expect(onFindingChange).toHaveBeenLastCalledWith(true));
    await stream.send(done(fixture));
    await waitFor(() => expect(onFindingChange).toHaveBeenLastCalledWith(false));
  });

  it("lists Every team first, then the eleven other teams and not the asker", async () => {
    const rows = await partnerRows();
    expect(rows).toHaveLength(12);
    expect(rows[0].textContent).toContain("Every team");
    expect(rows.some((row) => row.textContent?.includes("All You Need Is Love"))).toBe(false);
  });

  it("keeps the find button on with no partner picked", async () => {
    expect(findButton().disabled).toBe(false);
    await pickPartner(/Lil Fridge/);
    expect(findButton().disabled).toBe(false);
  });

  it("posts the season and the asker with no partner to the find stream with the passphrase", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    const [url, init] = fetchStub.mock.calls[0];
    expect(url).toBe("https://api.example.test/clients/cpc/find-stream");
    expect(init.method).toBe("POST");
    expect(init.headers["X-League-Passphrase"]).toBe("localtest");
    expect(JSON.parse(init.body)).toEqual({ season: 2026, asker: 2 });
  });

  it("posts the picked partner, and Every team clears it", async () => {
    streamOf(fixture);
    await findWithPartner();
    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(JSON.parse(fetchStub.mock.calls[0][1].body)).toEqual({
      season: 2026,
      asker: 2,
      partner: 3,
    });
    await pickPartner(/Every team/);
    expect(cards()).toHaveLength(0);
    expect(partnerButton().textContent).toContain("Every team");
    streamOf(fixture);
    fireEvent.click(findButton());
    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(JSON.parse(fetchStub.mock.calls[1][1].body)).toEqual({ season: 2026, asker: 2 });
  });

  it("lands the cards in one list under the hero, each led by its Lean, with the Case and no headline", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    const list = screen.getByRole("list", { name: "Trade ideas" });
    expect(within(list).getAllByRole("article")).toHaveLength(3);
    cards().forEach((card, i) => {
      const trade = fixture.trades[i];
      expect(within(card).getByRole("heading", { level: 3 }).textContent).toBe(trade.lean!);
      expect(within(card).getByText(trade.case!)).toBeTruthy();
      for (const side of trade.sides)
        for (const player of side.gives) expect(card.textContent).toContain(player.name);
    });
  });

  it("shows each trade as a Ledger: You get and You give columns, a row per player with the rank, and a total under each", async () => {
    streamOf(FIVE);
    find();
    await waitFor(() => expect(cards()).toHaveLength(5));
    const [one, two, three] = cards();
    const column = (card: HTMLElement, name: RegExp) => within(card).getByRole("list", { name });
    expect(within(one).getByText("You get · 1")).toBeTruthy();
    expect(within(one).getByText("You give · 1")).toBeTruthy();
    expect(within(two).getByText("You get · 1")).toBeTruthy();
    expect(within(two).getByText("You give · 2")).toBeTruthy();
    expect(within(three).getByText("You get · 2")).toBeTruthy();
    expect(within(three).getByText("You give · 3")).toBeTruthy();
    const gets = within(column(three, /You get/)).getAllByRole("listitem");
    expect(gets.map((row) => row.textContent)).toEqual([
      "Emeka EgbukaWR · TB · WR24",
      "Roschon JohnsonRB · CHI · RB50",
    ]);
    const gives = within(column(three, /You give/)).getAllByRole("listitem");
    expect(gives.map((row) => row.textContent)).toEqual([
      "Kenneth Walker IIIRB · SEA · RB8",
      "Tre TuckerWR · LV · WR16",
      "Colston LovelandTE · CHI · TE26",
    ]);
    for (const row of [...gets, ...gives]) expect(row.textContent).not.toMatch(/\d+\.\d/);
    expect(within(three).getByText("68.0").closest("[data-total]")?.textContent).toBe(
      "Trade value 68.0",
    );
    expect(within(three).getByText("62.5").closest("[data-total]")?.textContent).toBe(
      "Trade value 62.5",
    );
  });

  it("states the gap of the two totals in one plain line under them", async () => {
    streamOf(FIVE);
    find();
    await waitFor(() => expect(cards()).toHaveLength(5));
    const gap = (card: HTMLElement) => card.querySelector("[data-gap]")?.textContent;
    expect(gap(cards()[2])).toBe("You get 9% more trade value");
    expect(gap(cards()[0])).toBe("You give 11% more trade value");
    expect(gap(cards()[3])).toBe("Even in trade value");
    expect(gap(cards()[4])).toBe("You give 33% more trade value");
  });

  it("shows no total and no gap line when the week has no chart", async () => {
    streamOf({
      ...fixture,
      trades: [pickOf(["Tre Tucker"], ["Emeka Egbuka"], [null, null])],
      near: [],
    });
    find();
    await waitFor(() => expect(cards()).toHaveLength(1));
    expect(cards()[0].querySelector("[data-total]")).toBeNull();
    expect(cards()[0].querySelector("[data-gap]")).toBeNull();
    expect(cards()[0].textContent).toContain("You get · 1");
  });

  it("shows no gap line when a side has no trade value", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(cards()[0].querySelector("[data-gap]")).toBeNull();
    expect(cards()[1].querySelector("[data-gap]")?.textContent).toBe(
      "You give 56% more trade value",
    );
  });

  it("shows each card as its trade part comes, and the count line counts the trades still to come down to none", async () => {
    const stream = heldStream();
    find();
    await stream.send(step("Picking the best 5", true));
    expect(cards()).toHaveLength(0);
    expect(screen.queryByText(/^Writing \d+ more trade/)).toBeNull();
    await stream.send(trade(0, 5, FIVE.trades[0]));
    expect(cards()).toHaveLength(1);
    expect(within(cards()[0]).getByText(FIVE.trades[0].lean as string)).toBeTruthy();
    expect(screen.getByText("Writing 4 more trades")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Finding Trades" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Close, but not sent/ })).toBeNull();
    expect(
      (within(cards()[0]).getByRole("button", { name: "See the Full Result" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    await stream.send(trade(1, 5, FIVE.trades[1]), trade(2, 5, FIVE.trades[2]));
    expect(cards()).toHaveLength(3);
    expect(screen.getByText("Writing 2 more trades")).toBeTruthy();
    await stream.send(trade(3, 5, FIVE.trades[3]));
    expect(screen.getByText("Writing 1 more trade")).toBeTruthy();
    await stream.send(trade(4, 5, FIVE.trades[4]));
    expect(cards()).toHaveLength(5);
    expect(screen.queryAllByText(/^Writing \d+ more trade/)).toHaveLength(0);
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual(
      [1, 2, 3, 4, 5].map((n) => `Trade ${n} of 5`),
    );
    await stream.send(step("Picked the best 5", false), done(FIVE));
    stream.end();
    await screen.findByRole("button", { name: /^Close, but not sent/ });
    expect(cards()).toHaveLength(5);
    expect(
      (within(cards()[0]).getByRole("button", { name: "See the Full Result" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  it("counts the trades still to come from the count of the pick, from the first card, and down when a trade drops", async () => {
    const stream = heldStream();
    find();
    await stream.send(step("Picking the best 5", true), tradesCount(3));
    expect(screen.queryByText(/^Writing \d+ more trade/)).toBeNull();
    await stream.send(trade(0, 3, FIVE.trades[0]));
    expect(screen.getByText("Writing 2 more trades")).toBeTruthy();
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual(["Trade 1 of 3"]);
    await stream.send(tradesCount(2));
    expect(screen.getByText("Writing 1 more trade")).toBeTruthy();
    await stream.send(trade(1, 2, FIVE.trades[1]));
    expect(screen.queryAllByText(/^Writing \d+ more trade/)).toHaveLength(0);
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual([
      "Trade 1 of 2",
      "Trade 2 of 2",
    ]);
    await stream.send(tradesDone, done({ ...FIVE, trades: FIVE.trades.slice(0, 2) }));
    stream.end();
    await screen.findByRole("button", { name: /^Close, but not sent/ });
    expect(cards()).toHaveLength(2);
  });

  it("shows the cards of the answer when it keeps fewer trades than the stream counted", async () => {
    const stream = heldStream();
    find();
    await stream.send(
      trade(0, 5, FIVE.trades[0]),
      trade(1, 5, FIVE.trades[1]),
      trade(2, 5, FIVE.trades[2]),
    );
    expect(screen.getByText("Writing 2 more trades")).toBeTruthy();
    await stream.send(done({ ...FIVE, trades: FIVE.trades.slice(0, 3) }));
    stream.end();
    await screen.findByRole("button", { name: /^Close, but not sent/ });
    expect(cards()).toHaveLength(3);
    expect(screen.queryAllByText(/^Writing \d+ more trade/)).toHaveLength(0);
  });

  it("drops the count line as soon as the stream says the pick has no more trades, before the answer", async () => {
    const stream = heldStream();
    find();
    await stream.send(
      trade(0, 5, FIVE.trades[0]),
      trade(1, 5, FIVE.trades[1]),
      trade(2, 5, FIVE.trades[2]),
    );
    expect(screen.getByText("Writing 2 more trades")).toBeTruthy();
    await stream.send(tradesDone);
    expect(screen.queryAllByText(/^Writing \d+ more trade/)).toHaveLength(0);
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual([
      "Trade 1 of 3",
      "Trade 2 of 3",
      "Trade 3 of 3",
    ]);
    expect(screen.getByRole("region", { name: "Finding Trades" })).toBeTruthy();
    await stream.send(done({ ...FIVE, trades: FIVE.trades.slice(0, 3) }));
    stream.end();
    await screen.findByRole("button", { name: /^Close, but not sent/ });
    expect(cards()).toHaveLength(3);
  });

  it("shows up to 5 cards, then the near ideas folded under Close, but not sent", async () => {
    streamOf(FIVE);
    find();
    await waitFor(() => expect(cards()).toHaveLength(5));
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual([
      "Trade 1 of 5",
      "Trade 2 of 5",
      "Trade 3 of 5",
      "Trade 4 of 5",
      "Trade 5 of 5",
    ]);
    const fold = screen.getByRole("button", { name: "Close, but not sent · 3" });
    expect(fold.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(FIVE.near[0].reason)).toBeNull();
    fireEvent.click(fold);
    expect(fold.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById(fold.getAttribute("aria-controls")!) as HTMLElement;
    expect(panel.hasAttribute("hidden")).toBe(false);
    const ideas = within(panel).getAllByRole("listitem");
    expect(ideas).toHaveLength(3);
    FIVE.near.forEach((idea, i) => {
      expect(ideas[i].textContent).toContain(idea.reason);
      for (const side of idea.sides)
        for (const player of side.gives) expect(ideas[i].textContent).toContain(player.name);
    });
    expect(
      cards()[4].compareDocumentPosition(fold) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps at most 5 picks and 3 near ideas", async () => {
    const extra = pickOf(["Tre Tucker"], ["Roschon Johnson"], [20, 21]);
    const more = nearOf(["Tre Tucker"], ["Roschon Johnson"], "One more reason.");
    streamOf({ ...FIVE, trades: [...FIVE.trades, extra], near: [...FIVE.near, more] });
    find();
    await waitFor(() => expect(cards()).toHaveLength(5));
    expect(screen.getByRole("button", { name: "Close, but not sent · 3" })).toBeTruthy();
  });

  it("shows no near fold when the answer has no near idea", async () => {
    streamOf({ ...FIVE, near: [] });
    find();
    await waitFor(() => expect(cards()).toHaveLength(5));
    expect(screen.queryByRole("button", { name: /Close, but not sent/ })).toBeNull();
  });

  it("clamps the Case of a card to 3 lines", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    const text = within(cards()[0]).getByText(fixture.trades[0].case!);
    expect(text.classList.contains("line-clamp-3")).toBe(true);
  });

  it("folds the Bullets of a card under one button, and a tap opens the rows with their Marks", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    const card = cards()[0];
    const trade = fixture.trades[0];
    const fold = within(card).getByRole("button", {
      name: `Why it works · ${trade.bullets.length}`,
    });
    expect(fold.getAttribute("aria-expanded")).toBe("false");
    expect(
      within(card).queryByRole("button", { name: new RegExp(trade.bullets[0].text) }),
    ).toBeNull();
    fireEvent.click(fold);
    expect(fold.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById(fold.getAttribute("aria-controls")!) as HTMLElement;
    expect(panel.hasAttribute("hidden")).toBe(false);
    const rows = within(panel).getAllByRole("button", { expanded: false });
    expect(rows).toHaveLength(trade.bullets.length);
    trade.bullets.forEach((bullet, n) => {
      expect(rows[n].textContent).toContain(bullet.text);
      expect(rows[n].textContent).toContain(bullet.mark);
    });
  });

  it("opens the fact of a Bullet row on a tap", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    fireEvent.click(within(cards()[0]).getByRole("button", { name: /Why it works/ }));
    const bullet = fixture.trades[0].bullets[0];
    const row = within(cards()[0]).getByRole("button", { name: new RegExp(bullet.text) });
    fireEvent.click(row);
    expect(row.getAttribute("aria-expanded")).toBe("true");
    const fact = document.getElementById(row.getAttribute("aria-controls")!) as HTMLElement;
    expect(fact.textContent).toBe(bullet.fact_text);
  });

  it("shows no letter grade on any card", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    for (const card of cards()) expect(card.textContent).not.toMatch(LETTER);
  });

  it("shows Find in one hero with its title, the line, Your team, the partner, the chips, and the button", async () => {
    const hero = screen.getAllByRole("region", { name: "Trade Ideas" }).at(-1) as HTMLElement;
    expect(within(hero).getByRole("heading", { level: 1, name: "Trade Ideas" })).toBeTruthy();
    expect(within(hero).getByText("Who has a trade for you?")).toBeTruthy();
    expect(within(hero).getByRole("button", { name: /Your team/ }).textContent).toContain(
      "All You Need Is Love",
    );
    expect(within(hero).getByRole("button", { name: /Trade with/ }).textContent).toContain(
      "Every team",
    );
    expect(within(hero).getByRole("radiogroup", { name: "Position" })).toBeTruthy();
    expect(within(hero).getByRole("button", { name: "Find a Trade" })).toBeTruthy();
    await pickPartner(/Lil Fridge/);
    expect(within(hero).getByRole("button", { name: /Trade with/ }).textContent).toContain(
      "Lil Fridge",
    );
  });

  it("marks the partner row of the pick as a pressed toggle", async () => {
    await pickPartner(/Lil Fridge/);
    const rows = await partnerRows();
    const lit = rows.filter((row) => row.getAttribute("aria-pressed") === "true");
    expect(lit.map((row) => row.textContent)).toEqual([expect.stringContaining("Lil Fridge")]);
    expect(rows.map((row) => row.hasAttribute("data-pressed"))).toEqual(
      rows.map((row) => row === lit[0]),
    );
  });

  it("hands a pick of Your team to the form", async () => {
    fireEvent.click(screen.getByRole("button", { name: /Your team/ }));
    const rows = within(await screen.findByRole("list", { name: "Teams" })).getAllByRole("button");
    fireEvent.click(rows.find((row) => row.textContent?.includes("Lil Fridge")) as HTMLElement);
    expect(onAsker).toHaveBeenCalledWith(3);
  });

  it("names each result card by its place, with See the Full Result", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(cards().map((card) => card.getAttribute("aria-label"))).toEqual([
      "Trade 1 of 3",
      "Trade 2 of 3",
      "Trade 3 of 3",
    ]);
    expect(within(cards()[0]).getByRole("button", { name: "See the Full Result" })).toBeTruthy();
  });

  it("opens the trade of a card with the document of the find, so the form shows its read", async () => {
    streamOf(fixture);
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    cards().forEach((card, i) => {
      fireEvent.click(within(card).getByRole("button", { name: "See the Full Result" }));
      expect(onOpen).toHaveBeenLastCalledWith(
        fixture.trades[i],
        expect.objectContaining({ season: fixture.season, trades: fixture.trades }),
      );
    });
  });

  it("shows the fact lines of each shortlist offer after a fallback, with no Lean and no row", async () => {
    const lines = [
      "Tre Tucker (WR, LV) scored 11.1 points per game over 6 games before the trade.",
      "Second line.",
    ];
    const trades = fixture.trades.map((t) => ({
      ...t,
      lean: null,
      case: null,
      bullets: [],
      fact_lines: lines,
    }));
    streamOf({ ...fixture, fallback: true, trades });
    find();
    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(
      screen.getByText(
        "The picks did not come through. These are the trades the search kept, with their facts.",
      ),
    ).toBeTruthy();
    cards().forEach((card, i) => {
      expect(card.textContent).not.toContain(fixture.trades[i].lean);
      expect(within(card).queryByRole("button", { name: /Why it works/ })).toBeNull();
      const facts = within(card).getByRole("list", { name: "Facts" });
      expect(
        within(facts)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(lines);
      expect(within(card).getByRole("button", { name: "See the Full Result" })).toBeTruthy();
    });
  });

  it("shows the empty line when no trade works", async () => {
    streamOf({ ...fixture, trades: [], empty: EMPTY_LINE });
    find();
    expect(await screen.findByText(EMPTY_LINE)).toBeTruthy();
    expect(cards()).toHaveLength(0);
  });

  it("shows the as-of line as on the analyze result", async () => {
    streamOf(fixture);
    find();
    const asOf = await screen.findByText(/^Stats through/);
    expect(asOf.textContent).toMatch(
      /^Stats through week 5, plus 14 week 6 games · Usage pending for 8 games · rosters fetched /,
    );
  });

  it("shows the wait line on a 429", async () => {
    answer(429, { detail: "slow down" }, { "Retry-After": "12" });
    find();
    expect(await screen.findByText("Too many requests. Try again in 12 seconds.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeTruthy();
  });

  it("shows the API message on a 422", async () => {
    answer(422, { detail: { message: "Pick two different teams." } });
    find();
    expect(await screen.findByText("Pick two different teams.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeTruthy();
    expect(onRostersStale).toHaveBeenCalledTimes(1);
  });

  it("shows the error line and Try Again in the hero when the find route answers 500", async () => {
    answer(500);
    find();
    const hero = screen.getAllByRole("region", { name: "Trade Ideas" }).at(-1) as HTMLElement;
    expect(await within(hero).findByText("The API did not answer. Try again.")).toBeTruthy();
    expect(within(hero).getByRole("button", { name: "Try Again" })).toBeTruthy();
    expect(within(hero).queryByRole("button", { name: "Find a Trade" })).toBeNull();
  });

  it("shows the line of an error part of the stream, and Try Again runs the find again", async () => {
    const stream = heldStream();
    find();
    await stream.send(step("Reading 11 teams", true), {
      type: "data-error",
      data: { status: 503, line: "The search failed. Try again." },
    });
    expect(await screen.findByText("The search failed. Try again.")).toBeTruthy();
    streamOf(fixture);
    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(fetchStub).toHaveBeenCalledTimes(2);
  });

  it("shows the same down line as the trade form on a 503 with no detail", async () => {
    answer(503);
    find();
    expect(
      await screen.findByText("The analyzer is down for the moment. Try again in a few minutes."),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeTruthy();
    expect(onRostersStale).not.toHaveBeenCalled();
  });

  it("asks for the passphrase again on a 401", async () => {
    answer(401, { detail: "bad passphrase" });
    find();
    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });
});
