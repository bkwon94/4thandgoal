/**
 * Tests for the personal Topics of the front door at /. Each test renders the page with the fixed copy of the published data of cpc,
 * and the personal route plays a stream that the API recorded in a live run with the real Jev and the real Claude.
 */
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  mock,
  onTestFinished,
  setDefaultTimeout,
  spyOn,
} from "bun:test";
import { stubGlobal } from "../../test/stubs";
import { useFakeClock } from "../../test/fake-clock";
import { fixturePublished, readFixtureSite } from "@/fixtures/sites";
import { clientValues } from "@/generated/client-values";
import { loadFrontDoor } from "@/lib/data/front-door-data";
import { FIXING_LINE } from "./front-door/free-answer";
import { MISS_LEAD } from "./front-door/miss-card";
import HomePage from "./front-door/door-page";

/* The temp folders of the tests. Each one goes after its test, so a run leaves no folder in the temp folder of the OS. */
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/* The path to "Checked" holds "Checking" for HOLD_MS after the stream, and a loaded CPU can take seconds for the
   renders before it. So each wait for an Answer gets 8 s, inside a test limit of 15 s. */
setDefaultTimeout(15_000);

useFakeClock();

/* The readers of public/ read the fixed copy of the cpc data, so a weekly publish never changes these tests. Each test
   sets the folder, and the preload puts the real one back after each test. */
beforeEach(() => readFixtureSite("cpc"));

const PASSPHRASE = "cornerstone-test";
const LIL_FRIDGE = 3;
const BO_GIRDS = 6;
const fetchStub = mock();
const streams: (() => Response)[] = [];

// The path comes from this file and not from the working folder, because the tests point the working folder at the fixed copy.
const recorded = (name: string) =>
  readFileSync(join(__dirname, "..", "fixtures", "personal-answer", `${name}.sse`), "utf8");
const personalCalls = () =>
  fetchStub.mock.calls.filter(([url]) => String(url).endsWith("/personal"));

function sse(body: ReadableStream<Uint8Array> | string): Response {
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
  });
}

/* A recorded stream that holds back every line from the first text part on, until the test calls `release`. */
function heldStream(name: string) {
  const lines = recorded(name)
    .split("\n\n")
    .filter((line) => line.trim() !== "");
  const at = lines.findIndex((line) => line.includes('"text-start"'));
  const encoder = new TextEncoder();
  let release = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const line of lines.slice(0, at)) controller.enqueue(encoder.encode(`${line}\n\n`));
      release = () => {
        for (const line of lines.slice(at)) controller.enqueue(encoder.encode(`${line}\n\n`));
        controller.close();
      };
    },
  });
  streams.push(() => sse(body));
  return () => release();
}

/* Open "More" and tap one Topic of the list. */
async function tapInMore(name: string) {
  fireEvent.click(await screen.findByRole("button", { name: "More" }));
  const list = await screen.findByRole("list", { name: "All Topics" });
  fireEvent.click(within(list).getByRole("button", { name: new RegExp(`^${name}:`) }));
}

async function articleWith(name: string, text: string) {
  await waitFor(() => expect(screen.getByRole("article", { name }).textContent).toContain(text), {
    timeout: 8000,
  });
  return screen.getByRole("article", { name });
}

beforeEach(() => {
  fetchStub.mockImplementation(async (url: string) => {
    if (String(url).endsWith("/personal"))
      return streams.shift()?.() ?? new Response("", { status: 500 });
    return new Response("", { status: 404 });
  });
  stubGlobal("fetch", fetchStub);
  localStorage.setItem("cpc.your-team", String(LIL_FRIDGE));
  localStorage.setItem("cpc.passphrase", PASSPHRASE);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  fetchStub.mockReset();
  streams.length = 0;
});

describe("the personal Topics of Lil Fridge", () => {
  it("sends the Topic and Your team with the passphrase to the personal route of the client", async () => {
    streams.push(() => sse(recorded("weak-spots")));
    render(<HomePage />);
    await tapInMore("Weak spots");
    await waitFor(() => expect(personalCalls()).toHaveLength(1));
    const [url, init] = personalCalls()[0];
    expect(url).toMatch(/\/clients\/cpc\/personal$/);
    expect(new Headers(init.headers).get("X-League-Passphrase")).toBe(PASSPHRASE);
    expect(JSON.parse(init.body)).toMatchObject({
      topic: "weak_spots",
      roster_id: LIL_FRIDGE,
      team: null,
    });
    // A tap sends no typed question, so the API may serve its kept Answer.
    expect(JSON.parse(init.body)).not.toHaveProperty("question");
  });

  it("shows the data block alone first, then the text under it, then checked (AT-18, AT-20)", async () => {
    const release = heldStream("weak-spots");
    render(<HomePage />);
    await tapInMore("Weak spots");
    // The block of the recorded run: QB and RB both rank 7th of 12, with no hole.
    const answer = await articleWith("Weak spots", "Weakest spot");
    expect(answer.textContent).toContain("7th of 12");
    expect(answer.textContent).not.toContain("Your team has no true holes");
    expect(answer.textContent).not.toContain("Checked");
    expect(within(answer).queryByRole("link", { name: /Read the full report/ })).toBeNull();
    release();
    await articleWith("Weak spots", "Checked");
    expect(answer.textContent).toContain("Your team has no true holes.");
    // The text sits under the data block in the card.
    const text = answer.textContent ?? "";
    expect(text.indexOf("Weakest spot")).toBeLessThan(text.indexOf("Your team has no true holes"));
    expect(
      within(answer)
        .getByRole("link", { name: /Read the full report/ })
        .getAttribute("href"),
    ).toBe(`/2026/managers/${LIL_FRIDGE}/`);
  });

  it("shows the first line as a live step before the data block lands", async () => {
    streams.push(() => sse(new ReadableStream<Uint8Array>({ start() {} })));
    render(<HomePage />);
    await tapInMore("Weak spots");
    const answer = await articleWith("Weak spots", "Reading the league…");
    const [step] = within(within(answer).getByRole("list", { name: "Steps" })).getAllByRole(
      "listitem",
    );
    expect(step.getAttribute("data-state")).toBe("live");
  });

  it("shows a live Writing step between the data block and the text, and drops it with the check", async () => {
    const release = heldStream("weak-spots");
    render(<HomePage />);
    await tapInMore("Weak spots");
    const answer = await articleWith("Weak spots", "Weakest spot");
    const steps = () => within(answer).queryByRole("list", { name: "Steps" });
    await waitFor(() => expect(steps()?.textContent).toContain("Writing…"));
    // The step sits under the data block, where the text lands.
    const text = answer.textContent ?? "";
    expect(text.indexOf("Weakest spot")).toBeLessThan(text.indexOf("Writing…"));
    release();
    await articleWith("Weak spots", "Checked");
    expect(answer.textContent).not.toContain("Writing");
  });

  it("keeps a checked Answer, so a reload shows it with no new stream (AT-29, story 36)", async () => {
    streams.push(() => sse(recorded("weak-spots")));
    const first = render(<HomePage />);
    await tapInMore("Weak spots");
    await articleWith("Weak spots", "Checked");
    // The Thread keeps the Answer once the stream ends, a render after the mark shows "Checked". A loaded CPU can take
    // seconds for that render, so the wait gets 8 s, as each wait for an Answer does.
    await waitFor(() => expect(localStorage.getItem("cpc.thread")).toContain("no true holes"), {
      timeout: 8000,
    });
    first.unmount();
    render(<HomePage />);
    const kept = await articleWith("Weak spots", "Your team has no true holes.");
    expect(kept.textContent).toContain("Checked");
    expect(personalCalls()).toHaveLength(1);
  });

  it("plays a kept Answer of the API at once, with its block and checked", async () => {
    // A kept Answer never streams: no word plays its blur, and no "Checking" mark shows (AT-8).
    let streamed = false;
    const observer = new MutationObserver(() => {
      if (document.body.textContent?.includes("Checking") || document.querySelector(".stream-word"))
        streamed = true;
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    onTestFinished(() => observer.disconnect());
    streams.push(() => sse(recorded("weak-spots-kept")));
    render(<HomePage />);
    await tapInMore("Weak spots");
    const answer = await articleWith("Weak spots", "Checked");
    expect(answer.textContent).toContain("Weakest spot");
    expect(answer.textContent).toContain("Your team has no true holes.");
    expect(streamed).toBe(false);
  });

  it("fades a failed first text, shows the fixing line, and keeps only the checked rewrite (AT-21)", async () => {
    streams.push(() => sse(recorded("stack-up-fixed")));
    render(<HomePage />);
    await tapInMore("How you stack up");
    const answer = await articleWith("How you stack up", "Checked");
    expect(answer.textContent).toContain("Your worst part is Season Production");
    expect(answer.textContent).not.toContain("Your weakest part is Season Production");
    expect(answer.textContent).not.toContain(FIXING_LINE);
    expect(answer.textContent).toContain("Projection Ahead");
  });

  it("says on the data block of How you stack up that the grade is as of today (ticket 32)", async () => {
    streams.push(() => sse(recorded("stack-up-fixed")));
    render(<HomePage />);
    await tapInMore("How you stack up");
    const answer = await articleWith("How you stack up", "Checked");
    expect(within(answer).getByText("as of today")).toBeTruthy();
  });

  it("shows no as of label on the data block of Weak spots (ticket 32)", async () => {
    streams.push(() => sse(recorded("weak-spots")));
    render(<HomePage />);
    await tapInMore("Weak spots");
    const answer = await articleWith("Weak spots", "Checked");
    expect(within(answer).queryByText("as of today")).toBeNull();
  });

  it("never shows the failed first text, and shows the rewrite only with Checked (H10)", async () => {
    const seen: { failed: boolean; early: boolean } = { failed: false, early: false };
    const observer = new MutationObserver(() => {
      const text = document.body.textContent ?? "";
      if (text.includes("Your weakest part is Season Production")) seen.failed = true;
      if (text.includes("Your worst part is Season Production") && !text.includes("Checked"))
        seen.early = true;
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    onTestFinished(() => observer.disconnect());
    streams.push(() => sse(recorded("stack-up-fixed")));
    render(<HomePage />);
    await tapInMore("How you stack up");
    await articleWith("How you stack up", "Your worst part is Season Production");
    expect(seen).toEqual({ failed: false, early: false });
  });

  it("turns a second failed check into the honest miss with the closest Topics", async () => {
    streams.push(() => sse(recorded("weak-spots-miss")));
    render(<HomePage />);
    await tapInMore("Weak spots");
    const miss = await articleWith("Weak spots", MISS_LEAD);
    const chips = within(within(miss).getByRole("group", { name: "Closest Topics" })).getAllByRole(
      "button",
    );
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "How you stack up",
      "Waiver targets",
      "Trade ideas",
    ]);
  });

  it("keeps the data block of an honest miss, with the miss line in the place of the text (H17)", async () => {
    streams.push(() => sse(recorded("weak-spots-miss")));
    const first = render(<HomePage />);
    await tapInMore("Weak spots");
    const miss = await articleWith("Weak spots", MISS_LEAD);
    expect(miss.textContent).toContain("Weakest spot");
    expect(miss.textContent).toContain("7th of 12");
    const text = miss.textContent ?? "";
    expect(text.indexOf("Weakest spot")).toBeLessThan(text.indexOf(MISS_LEAD));
    expect(text).not.toContain("Checked");
    // The miss stays in the Thread with its block, so a reload shows both with no new stream.
    await waitFor(() => expect(localStorage.getItem("cpc.thread")).toContain("Weakest spot"));
    first.unmount();
    render(<HomePage />);
    const kept = await articleWith("Weak spots", MISS_LEAD);
    expect(kept.textContent).toContain("7th of 12");
    expect(personalCalls()).toHaveLength(1);
  });

  it("shows the cap line with the closest Topics past the team cap, and hides the chips (AT-37)", async () => {
    // The stream of a live run with 25 Answers of Lil Fridge seeded in the store: no Claude call, and the cap line.
    streams.push(() => sse(recorded("stack-up-cap")));
    render(<HomePage />);
    await tapInMore("How you stack up");
    const cap = await articleWith("How you stack up", "That's 25 questions today.");
    expect(cap.textContent).toContain("Ask again tomorrow.");
    expect(cap.textContent).not.toContain("Checked");
    const chips = within(within(cap).getByRole("group", { name: "Closest Topics" })).getAllByRole(
      "button",
    );
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "Weak spots",
      "Power rankings",
      "Your season",
    ]);
    expect(screen.queryByRole("group", { name: "Suggestions" })).toBeNull();
    // The cap item stays in the Thread, so a reload shows the line again with no new stream.
    await waitFor(() => expect(localStorage.getItem("cpc.thread")).toContain("questions today"));
  });

  it("shows no report link on waiver targets when the client omits the waiver package", async () => {
    streams.push(() => sse(recorded("waiver-targets")));
    render(<HomePage />);
    await tapInMore("Waiver targets");
    const answer = await articleWith("Waiver targets", "Checked");
    expect(answer.textContent).toContain("Sione Vaki");
    // The fixed copy of cpc holds a waiver file, but cpc builds no waiver page, so a link would give a 404.
    expect(within(answer).queryByRole("link", { name: /Read the full report/ })).toBeNull();
  });

  it("shows the waiver list of Bo Girds: each row with the position, the team, the projection, and the slot, and a tap opens the why (AT-29)", async () => {
    // The stream that the API recorded for Bo Girds in week 10 with the real Jev and the real Claude.
    localStorage.setItem("cpc.your-team", String(BO_GIRDS));
    streams.push(() => sse(recorded("waiver-list")));
    render(<HomePage />);
    await tapInMore("Waiver targets");
    const answer = await articleWith("Waiver targets", "Checked");
    const list = within(answer).getByRole("list", { name: "2 free agents worth a claim" });
    const [first, second] = within(list).getAllByRole("listitem");
    const toggle = within(first).getByRole("button", { name: /J\.J\. McCarthy/ });
    for (const part of ["QB · NYG", "16.9", "QB slot"]) expect(toggle.textContent).toContain(part);
    expect(within(second).getByRole("button", { name: /Shedeur Sanders/ }).textContent).toContain(
      "Bench",
    );
    // The row starts closed, so the why waits in place under it.
    const panel = document.getElementById(toggle.getAttribute("aria-controls") ?? "")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(panel.hasAttribute("hidden")).toBe(true);
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    await waitFor(() => expect(panel.hasAttribute("hidden")).toBe(false));
    expect(panel.textContent).toContain(
      "Projects 16.9 this week, over Malik Willis at 16.8 in your QB slot.",
    );
    expect(
      within(second)
        .getByRole("button", { name: /Shedeur Sanders/ })
        .getAttribute("aria-expanded"),
    ).toBe("false");
    // The list holds the why, so no stats and no rows show with it.
    expect(answer.textContent).not.toContain("Free agents read");
  });

  it("never names an inner tool, a rival, or the commissioner by name in the cards", async () => {
    for (const name of ["weak-spots", "stack-up-fixed", "waiver-targets"])
      streams.push(() => sse(recorded(name)));
    render(<HomePage />);
    for (const name of ["Weak spots", "How you stack up", "Waiver targets"]) {
      await tapInMore(name);
      await articleWith(name, "Checked");
    }
    const text = (screen.getByRole("region", { name: "Thread" }).textContent ?? "").toLowerCase();
    for (const word of ["jev", "advisor", "finder", "rival", "brian"])
      expect(text).not.toContain(word);
    // Three streams play one after another, each with its held "Checking" and fixing line, so the test takes longer.
  }, 15000);
});

describe("the links of the personal Topics", () => {
  /* A temp public/ folder with the latest week of the fixed copy of cpc and its managers file, but no waiver file. */
  async function dataWithoutWaiver() {
    const root = mkdtempSync(join(tmpdir(), "front-door-personal-"));
    roots.push(root);
    const from = fixturePublished("cpc", "2026");
    mkdirSync(join(root, "public", "2026", "week-08"), { recursive: true });
    for (const file of ["page.json", "topics.json"])
      copyFileSync(join(from, "week-08", file), join(root, "public", "2026", "week-08", file));
    copyFileSync(join(from, "managers.json"), join(root, "public", "2026", "managers.json"));
    // The readers read the working folder on each call. The preload restores the spy after the test.
    spyOn(process, "cwd").mockReturnValue(root);
    return { loadFrontDoor };
  }

  /* The client values of the build, with the package list set by the test. The fixed copy of cpc holds a waiver file,
     so only the package list tells whether the client has the waiver page. */
  async function dataWithPackages(packages: string[]) {
    // The reader reads the package list on each call, so the test sets it and puts the built list back at the end.
    const built = clientValues.packages;
    clientValues.packages = packages as typeof built;
    onTestFinished(() => {
      clientValues.packages = built;
    });
    return { loadFrontDoor };
  }

  it("give waiver targets the waiver page when the client takes the waiver package and the week has its file", async () => {
    const { loadFrontDoor } = await dataWithPackages(["week", "managers", "waiver"]);
    expect(loadFrontDoor()?.personalHrefs[LIL_FRIDGE]).toEqual({
      weak_spots: `/2026/managers/${LIL_FRIDGE}/`,
      stack_up: `/2026/managers/${LIL_FRIDGE}/`,
      waiver_targets: "/2026/week-08/waiver/",
    });
  });

  it("give waiver targets no link when the client omits the waiver package, even with a waiver file", async () => {
    const { loadFrontDoor } = await dataWithPackages(["week", "managers"]);
    expect(loadFrontDoor()?.personalHrefs[LIL_FRIDGE].waiver_targets).toBeNull();
    expect(loadFrontDoor()?.personalHrefs[LIL_FRIDGE].weak_spots).toBe(
      `/2026/managers/${LIL_FRIDGE}/`,
    );
  });

  it("give the manager Topics no link when the client omits the managers package, even with a managers file", async () => {
    const { loadFrontDoor } = await dataWithPackages(["week", "waiver"]);
    const hrefs = loadFrontDoor()?.personalHrefs[LIL_FRIDGE];
    expect(hrefs?.weak_spots).toBeNull();
    expect(hrefs?.stack_up).toBeNull();
    expect(hrefs?.waiver_targets).toBe("/2026/week-08/waiver/");
  });

  it("give waiver targets no link when the client publishes no waiver file", async () => {
    const { loadFrontDoor } = await dataWithoutWaiver();
    expect(loadFrontDoor()?.personalHrefs[LIL_FRIDGE].waiver_targets).toBeNull();
    expect(loadFrontDoor()?.personalHrefs[LIL_FRIDGE].weak_spots).toBe(
      `/2026/managers/${LIL_FRIDGE}/`,
    );
  });
});

/* Start or sit plays the stream of the API test over the live Sleeper week 10 of cpc, recorded on 2026-11-12. */
describe("Start or sit", () => {
  const rowsOf = (answer: HTMLElement) =>
    within(within(answer).getByRole("list", { name: "Week 10 lineup" })).getAllByRole("listitem");

  it("shows the lineup of Bo Girds in the Sleeper order with the team, the opponent, the kickoff, and the projection (AT-1)", async () => {
    streams.push(() => sse(recorded("start-sit")));
    render(<HomePage />);
    await tapInMore("Start or sit");
    await waitFor(() => expect(personalCalls()).toHaveLength(1));
    expect(JSON.parse(personalCalls()[0][1].body)).toMatchObject({ topic: "start_sit" });
    const answer = await articleWith("Start or sit", "Week 10 lineup");
    const rows = rowsOf(answer);
    // Each row starts with the label of its lineup slot.
    expect(rows.map((row) => row.textContent?.match(/^(QB|RB|WR|TE|FLEX|DEF)/)?.[0])).toEqual([
      "QB",
      "RB",
      "RB",
      "WR",
      "WR",
      "TE",
      "FLEX",
      "FLEX",
      "DEF",
    ]);
    const kickoff = new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(1794792000000));
    expect(rows[0].textContent).toBe(`QBAaron RodgersPIT vs CIN· ${kickoff}17.5`);
    // With no Swap, the header shows the total by projection, with no toggle.
    expect(answer.textContent).toContain("By projection 121.7");
    expect(within(answer).queryByRole("group", { name: "Lineup total" })).toBeNull();
  });

  it("names each player who cannot play in one line under the rows (AT-10)", async () => {
    streams.push(() => sse(recorded("start-sit")));
    render(<HomePage />);
    await tapInMore("Start or sit");
    const answer = await articleWith("Start or sit", "Can't play:");
    expect(answer.textContent).toContain("Can't play: L. Jackson IR (thumb)");
    expect(rowsOf(answer).some((row) => row.textContent?.includes("Lamar Jackson"))).toBe(false);
  });

  it("opens the first Q row on arrival with the body part, the practice level, and the Pivot (AT-7, AT-8)", async () => {
    streams.push(() => sse(recorded("start-sit-q")));
    render(<HomePage />);
    await tapInMore("Start or sit");
    const answer = await articleWith("Start or sit", "Week 10 lineup");
    const buttons = within(answer).getAllByRole("button", { expanded: true });
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toContain("Jared Goff");
    const detail = document.getElementById(buttons[0].getAttribute("aria-controls") ?? "");
    // The detail is the open panel that the row controls.
    expect(detail?.hasAttribute("hidden")).toBe(false);
    expect(detail?.textContent).toBe(
      "Chest · No practice report yetStart J. Goff if he is active. If he is ruled out, start P. Mahomes.",
    );
  });

  it("opens a closed row in place, so the rows above it keep their order and their state (AT-9)", async () => {
    streams.push(() => sse(recorded("start-sit-q")));
    render(<HomePage />);
    await tapInMore("Start or sit");
    const answer = await articleWith("Start or sit", "Week 10 lineup");
    const before = rowsOf(answer).map((row) => row.textContent);
    const [closed] = within(answer).getAllByRole("button", { expanded: false });
    const row = closed.closest("li");
    const above = rowsOf(answer).slice(0, rowsOf(answer).indexOf(row as HTMLElement));
    const aboveState = above.map(
      (item) => item.querySelector("button")?.getAttribute("aria-expanded") ?? null,
    );
    fireEvent.click(closed);
    expect(closed.getAttribute("aria-expanded")).toBe("true");
    // The detail opens inside its own row, under its line, so no row above it changes.
    const detail = document.getElementById(closed.getAttribute("aria-controls") ?? "");
    expect(row?.contains(detail ?? null)).toBe(true);
    await waitFor(() => expect(detail?.hasAttribute("hidden")).toBe(false));
    expect(rowsOf(answer).map((item) => item.textContent)).toEqual(before);
    expect(
      above.map((item) => item.querySelector("button")?.getAttribute("aria-expanded") ?? null),
    ).toEqual(aboveState);
  });

  /* The total that the header shows now. The rolling digits are hidden from the reader of the screen, so the value is
     on the label of the total. */
  const totalOf = (answer: HTMLElement) =>
    within(answer)
      .getByRole("group", { name: "Lineup total" })
      .querySelector("[data-total]")
      ?.getAttribute("data-total");

  it("reads each Swap row as Swap over the benched starter, struck through, with the first Swap open with its reason (AT-4)", async () => {
    streams.push(() => sse(recorded("start-sit-swap")));
    render(<HomePage />);
    await tapInMore("Start or sit");
    const answer = await articleWith("Start or sit", "Swap over");
    const rows = rowsOf(answer);
    const [washington, mumpfield] = [rows[2], rows[4]];
    expect(washington.textContent).toContain("Mike Washington Jr.");
    expect(washington.textContent).toContain("Swap over K. Williams");
    expect(washington.querySelector("s")?.textContent).toBe("K. Williams");
    expect(mumpfield.querySelector("s")?.textContent).toBe("M. Golden");
    // The first row with a Swap or a Q opens on arrival, and only that one.
    const open = within(answer).getAllByRole("button", { expanded: true });
    expect(open).toHaveLength(1);
    expect(open[0].closest<HTMLElement>("li")).toBe(washington);
    // The reason comes with the block after the check, and the open row shows it.
    await waitFor(() => {
      const detail = document.getElementById(open[0].getAttribute("aria-controls") ?? "");
      expect(detail?.textContent).toContain(
        "Mike Washington Jr. starts over Kyren Williams, because his role is larger this week.",
      );
    });
    const text = (screen.getByRole("region", { name: "Thread" }).textContent ?? "").toLowerCase();
    for (const word of ["jev", "advisor", "finder", "brian", "front door"])
      expect(text).not.toContain(word);
  });

  it("toggles the total between By projection and With 2 Swaps, and the Swap total is the sum of the rows (AT-11)", async () => {
    streams.push(() => sse(recorded("start-sit-swap")));
    render(<HomePage />);
    await tapInMore("Start or sit");
    const answer = await articleWith("Start or sit", "Swap over");
    // The two totals are one segmented control: a radio group with one checked total.
    const toggle = within(answer).getByRole("radiogroup", { name: "Total" });
    const swaps = within(toggle).getByRole("radio", { name: "With 2 Swaps" });
    const projection = within(toggle).getByRole("radio", { name: "By projection" });
    // The lineup shows the Swaps, so the total with the Swaps shows first.
    expect(swaps.getAttribute("aria-checked")).toBe("true");
    expect(totalOf(answer)).toBe("104.7");
    const sum = rowsOf(answer).reduce(
      (total, row) =>
        total + Number(row.querySelector("[data-projection]")?.getAttribute("data-projection")),
      0,
    );
    expect(sum.toFixed(1)).toBe("104.7");
    fireEvent.click(projection);
    expect(projection.getAttribute("aria-checked")).toBe("true");
    expect(totalOf(answer)).toBe("121.7");
    fireEvent.click(swaps);
    expect(totalOf(answer)).toBe("104.7");
  });

  it("gives the honest miss with no lineup when the read of the Swaps fails (AT-20)", async () => {
    streams.push(() => sse(recorded("start-sit-miss")));
    render(<HomePage />);
    await tapInMore("Start or sit");
    const miss = await articleWith("Start or sit", MISS_LEAD);
    expect(within(miss).queryByRole("list", { name: "Week 10 lineup" })).toBeNull();
    expect(miss.textContent).not.toContain("Swap");
  });
});
