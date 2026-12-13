/**
 * Tests for the front door at /. Each test renders the page with the fixed copy of the published data of a client and
 * reads what a manager sees: the sheet that asks for Your team on the first visit, then the empty Thread with the ask box.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  setSystemTime,
  spyOn,
} from "bun:test";
import { stubPhone } from "../../test/phone";
import { type FixtureClient, fixturePublished, readFixtureSite } from "@/fixtures/sites";
import HomePage from "./front-door/door-page";
// The jsdom stand-ins that the Drawer of the menu sheet needs.
import "@cpc/design/ui/sheet-jsdom";
import { standInForAnimate } from "@cpc/design/ui/sheet-drag-jsdom";
import { pinTradesOpen } from "../../test/trades-open";

/* The readers of public/ read the fixed copy of the cpc data, so a weekly publish never changes these tests. Each test
   sets the folder, and the preload puts the real one back after each test. */
beforeEach(() => readFixtureSite("cpc"));

/* The menu sheet closes at the desktop tier, and happy-dom has a desktop-wide window, so each test sees a phone. */
beforeEach(stubPhone);
/* Each action of the front door needs the league passphrase, so each test keeps one, as a manager does after the first
   action. */
beforeEach(() => localStorage.setItem("cpc.passphrase", "cornerstone-test"));

/* The temp public/ folders that homeOfClient made, so each test removes its own folder. */
const roots: string[] = [];

afterEach(() => {
  cleanup();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  localStorage.clear();
});

/* The page of these tests has its trades open, whatever the day of the build. */
pinTradesOpen();

describe("the front door of cpc", () => {
  it("has no week chip, and the menu button opens the sheet of pages (AT-45, AT-47)", () => {
    render(<HomePage />);
    expect(screen.queryByRole("navigation", { name: "Bottom menu", hidden: true })).toBeNull();
    expect(screen.queryByText(/^WK /, { selector: "summary" })).toBeNull();
    fireEvent.click(
      within(screen.getByRole("banner")).getByRole("button", { name: "Open the menu" }),
    );
    const sheet = screen.getByRole("navigation", { name: "Pages" });
    expect(within(sheet).getByRole("link", { name: /Ask about your team/ })).toBeTruthy();
    expect(
      within(sheet)
        .getByRole("link", { name: /Scores and recaps/ })
        .getAttribute("href"),
    ).toMatch(/^\/2026\/week-\d\d\/$/);
    expect(within(sheet).getByRole("button", { name: "Past weeks" })).toBeTruthy();
  });

  it("asks for Your team in a sheet that lists the 12 teams, with no skip, no close, and no login (AT-1)", async () => {
    render(<HomePage />);
    const sheet = await screen.findByRole("dialog", { name: "Which team is yours?" });
    const teams = within(sheet).getAllByRole("radio");
    expect(teams).toHaveLength(12);
    expect(teams[0].textContent).toContain("All You Need Is Love");
    expect(within(sheet).getByRole("radio", { name: /Lil Fridge/ })).toBeTruthy();
    expect(
      within(sheet).queryByRole("button", { name: /skip|close|later|log ?in|sign ?in/i }),
    ).toBeNull();
    expect(within(sheet).queryByRole("textbox")).toBeNull();
    expect(sheet.querySelector("input[type=password]")).toBeNull();
  });

  it("keeps Your team after a reload, so no sheet shows and the empty Thread asks about Lil Fridge (AT-2)", async () => {
    render(<HomePage />);
    const sheet = await screen.findByRole("dialog", { name: "Which team is yours?" });
    fireEvent.click(within(sheet).getByRole("radio", { name: /Lil Fridge/ }));
    // The check lands, then the sheet leaves.
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 3000 });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Ask about Lil Fridge");

    // A reload renders the page again from the static markup, with the store of the browser as it was.
    cleanup();
    render(<HomePage />);
    const heading = await screen.findByRole("heading", { level: 1, name: "Ask about Lil Fridge" });
    expect(heading).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the ask box at the center of the empty Thread, with a send button that waits for a question", async () => {
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    const thread = await screen.findByRole("region", { name: "Thread" });
    const box = within(thread).getByRole("form", { name: "Ask" });
    const field = within(box).getByRole("textbox", { name: "Ask a question" });
    const send = within(box).getByRole("button", { name: "Send" }) as HTMLButtonElement;
    expect(field.getAttribute("placeholder")).toBe("Ask about your team or the league");
    expect(send.disabled).toBe(true);
    fireEvent.change(field, { target: { value: "who am i playing sunday" } });
    expect(send.disabled).toBe(false);
  });

  it("grows the halo of the send button as the field fills, full at 24 letters (decision 07)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    const box = within(await screen.findByRole("region", { name: "Thread" })).getByRole("form", {
      name: "Ask",
    });
    const field = within(box).getByRole("textbox", { name: "Ask a question" });
    const halo = () =>
      within(box).getByRole("button", { name: "Send" }).style.getPropertyValue("--halo");
    expect(halo()).toBe("0");
    fireEvent.change(field, { target: { value: "who is first" } });
    expect(halo()).toBe("0.5");
    fireEvent.change(field, { target: { value: "who am i playing on sunday night" } });
    expect(halo()).toBe("1");
    // Spaces are no question, so the halo stays off.
    fireEvent.change(field, { target: { value: "   " } });
    expect(halo()).toBe("0");
  });

  it("opens the sheet again from the Thread, so a manager can change Your team", async () => {
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Your team: Lil Fridge. Change the team" }),
    );
    const sheet = await screen.findByRole("dialog", { name: "Which team is yours?" });
    expect(
      within(sheet)
        .getByRole("radio", { name: /Lil Fridge/ })
        .getAttribute("aria-checked"),
    ).toBe("true");
    fireEvent.click(within(sheet).getByRole("radio", { name: /Bo Girds/ }));
    await screen.findByRole("heading", { level: 1, name: "Ask about Bo Girds" }, { timeout: 3000 });
    expect(JSON.parse(localStorage.getItem("cpc.your-team")!)).toEqual({ season: 2026, team: 6 });
  });

  /* The sheet of a change of team closes three ways, and each way keeps the old team. */
  /* A tap on the dim is a press, a release, and a click, as in a browser. The Drawer holds the next click after a press outside
     it, so a tap with no click would swallow the first click of the next test. */
  const tapDim = () => {
    const dim = document.querySelector('[data-slot="drawer-backdrop"]') as HTMLElement;
    fireEvent.pointerDown(dim);
    fireEvent.pointerUp(dim);
    fireEvent.click(dim);
  };

  it.each([
    [
      "the close button",
      (sheet: HTMLElement) => fireEvent.click(within(sheet).getByRole("button", { name: "Close" })),
    ],
    ["Escape", (sheet: HTMLElement) => fireEvent.keyDown(sheet, { key: "Escape" })],
    ["a tap on the dim", () => tapDim()],
  ])(
    "closes the team sheet of a change of team with %s and keeps the old team",
    async (_, close) => {
      localStorage.setItem("cpc.your-team", "3");
      render(<HomePage />);
      fireEvent.click(
        await screen.findByRole("button", { name: "Your team: Lil Fridge. Change the team" }),
      );
      close(await screen.findByRole("dialog", { name: "Which team is yours?" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 3000 });
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Ask about Lil Fridge");
      expect(localStorage.getItem("cpc.your-team")).toBe("3");
    },
  );

  it("keeps the team sheet of the first visit open on Escape and on a tap on the dim, with no close button", async () => {
    // A refused dismissal springs the sheet back, and the spring needs an animation.
    onTestFinished(standInForAnimate());
    render(<HomePage />);
    const sheet = await screen.findByRole("dialog", { name: "Which team is yours?" });
    expect(within(sheet).queryByRole("button", { name: "Close" })).toBeNull();
    fireEvent.keyDown(sheet, { key: "Escape" });
    tapDim();
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(screen.getByRole("dialog", { name: "Which team is yours?" })).toBeTruthy();
  });

  it("asks again when the stored team is no team of the league", async () => {
    localStorage.setItem("cpc.your-team", "99");
    render(<HomePage />);
    expect(await screen.findByRole("dialog", { name: "Which team is yours?" })).toBeTruthy();
  });

  it("shows no hero, no four numbers, no midseason takeover, and no tool tiles (AT-50)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    const { container } = render(<HomePage />);
    await screen.findByRole("heading", { level: 1, name: "Ask about Lil Fridge" });
    expect(screen.queryByRole("region", { name: "Matchup of the Week" })).toBeNull();
    expect(screen.queryByRole("region", { name: "The week in numbers" })).toBeNull();
    expect(screen.queryByRole("region", { name: "2026 Midseason Report" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Tools" })).toBeNull();
    expect(container.querySelectorAll("canvas")).toHaveLength(0);
    // The menu keeps its links, but the main holds no link to a tool page.
    expect(within(screen.getByRole("main")).queryAllByRole("link")).toHaveLength(0);
  });
});

/* The clock of a test: a fixed day of the fantasy week. 2026-11-10 is a Tuesday and 2026-11-11 is a Wednesday.
   `setSystemTime` of `bun:test` fixes only `Date`, so each timer of the page still runs. */
function onDay(iso: string) {
  setSystemTime(new Date(iso));
}

/* The Suggestion chips of the front door, in their order, by their names. "More" leads the row. */
async function suggestionChips() {
  const row = await screen.findByRole("group", { name: "Suggestions" });
  return within(row).getAllByRole("button");
}

describe("the Suggestions of Lil Fridge", () => {
  afterEach(() => setSystemTime());

  it("show 3 Suggestions, each with a Topic name and one number, and More lists all 14 Topics (AT-4)", async () => {
    onDay("2026-11-11T12:00:00");
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    const [more, ...chips] = await suggestionChips();
    expect(more.textContent).toBe("More");
    expect(chips).toHaveLength(3);
    for (const chip of chips)
      expect(chip.getAttribute("aria-label")).toMatch(/^[A-Z][a-z ]+: .*\d/);
    fireEvent.click(more);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    const topics = within(await screen.findByRole("list", { name: "All Topics" })).getAllByRole(
      "listitem",
    );
    expect(topics.map((topic) => topic.querySelector("[data-topic-name]")?.textContent)).toEqual([
      "Week recap",
      "Your last matchup",
      "Your next matchup",
      "Power rankings",
      "Playoff race",
      "Your season",
      "Position leaders and recent trades",
      "Waiver targets",
      "How you stack up",
      "Weak spots",
      "Start or sit",
      "Sell high or buy low",
      "Trade ideas",
      "Trade check",
    ]);
  });

  it("put the week recap first on a Tuesday (AT-5)", async () => {
    onDay("2026-11-10T09:00:00");
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    const [, first] = await suggestionChips();
    expect(first.getAttribute("aria-label")).toBe("Week recap: You scored 80.11, 12th of 12");
  });

  it("drop an opened Topic from the 3 Suggestions after a reload, and keep it in More (AT-7)", async () => {
    onDay("2026-11-11T12:00:00");
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    const rankings = (await suggestionChips()).find((chip) =>
      chip.getAttribute("aria-label")?.startsWith("Power rankings"),
    );
    expect(rankings).toBeTruthy();
    // The first tap shows the fact, and the second tap opens the Topic.
    fireEvent.click(rankings!);
    fireEvent.click(rankings!);
    expect(await screen.findByRole("article", { name: "Power rankings" })).toBeTruthy();

    cleanup();
    render(<HomePage />);
    const [more, ...chips] = await suggestionChips();
    expect(chips).toHaveLength(3);
    expect(chips.map((chip) => chip.getAttribute("aria-label"))).not.toContainEqual(
      expect.stringMatching(/^Power rankings/),
    );
    fireEvent.click(more);
    const all = await screen.findByRole("list", { name: "All Topics" });
    expect(within(all).getByRole("button", { name: /^Power rankings/ })).toBeTruthy();
  });

  it("bring an opened Topic back when the week turns", async () => {
    onDay("2026-11-11T12:00:00");
    localStorage.setItem("cpc.your-team", "3");
    // An open of week 7 no longer counts in week 8.
    localStorage.setItem(
      "cpc.opened-topics",
      JSON.stringify({ "3": { week: 7, topics: { power_rankings: "6th, down 5" } } }),
    );
    render(<HomePage />);
    const labels = (await suggestionChips()).map((chip) => chip.getAttribute("aria-label"));
    expect(labels).toContainEqual(expect.stringMatching(/^Power rankings/));
  });

  it("show the power rankings Answer in the Thread with Read the full report to /rankings/ (AT-23)", async () => {
    onDay("2026-11-11T12:00:00");
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    fireEvent.click((await suggestionChips())[0]);
    fireEvent.click(
      within(await screen.findByRole("list", { name: "All Topics" })).getByRole("button", {
        name: /^Power rankings/,
      }),
    );
    const answer = await screen.findByRole("article", { name: "Power rankings" });
    // The text is the blurb of the rankings row of Lil Fridge, as the rankings page shows it.
    expect(answer.textContent).toContain("Lil Fridge tumbles 5 places after getting run by 41.");
    expect(
      within(answer).getByRole("link", { name: "Read the full report" }).getAttribute("href"),
    ).toBe("/rankings/");
  });

  it.each([
    ["Week recap", "/2026/week-08/"],
    ["Your last matchup", "/2026/week-08/#game-3-9"],
    ["Your next matchup", "/2026/week-08/#next-game-3-10"],
    ["Playoff race", "/2026/managers/#race"],
    ["Your season", "/2026/managers/3/"],
    ["Position leaders and recent trades", "/2026/week-08/#leaders"],
  ])("link the %s Answer to its page", async (name, href) => {
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    fireEvent.click((await suggestionChips())[0]);
    fireEvent.click(
      within(await screen.findByRole("list", { name: "All Topics" })).getByRole("button", {
        name: new RegExp(`^${name}`),
      }),
    );
    const answer = await screen.findByRole("article", { name });
    expect(
      within(answer).getByRole("link", { name: "Read the full report" }).getAttribute("href"),
    ).toBe(href);
  });
});

describe("the front door of NorCal", () => {
  it("lists the 12 teams of NorCal in the sheet", async () => {
    const Home = await homeOfClient("norcal");
    render(<Home />);
    const sheet = await screen.findByRole("dialog", { name: "Which team is yours?" });
    expect(within(sheet).getAllByRole("radio")).toHaveLength(12);
    expect(within(sheet).getByRole("radio", { name: /kaiedmonds/ })).toBeTruthy();
  });
});

/* A temp public/ folder with the fixed copy of the published files of one client, as its client build copies them. With
   nextWeek, it also holds a later latest week. */
async function homeOfClient(
  slug: FixtureClient,
  { nextWeek = false }: { nextWeek?: boolean } = {},
) {
  const root = mkdtempSync(join(tmpdir(), "home-page-"));
  roots.push(root);
  cpSync(fixturePublished(slug), join(root, "public"), { recursive: true });
  // The next week of a test is a rebuild that publishes week 9: the files of week 8 under the number 9.
  if (nextWeek) {
    const next = join(root, "public", "2026", "week-09");
    cpSync(join(root, "public", "2026", "week-08"), next, { recursive: true });
    for (const file of ["page.json", "topics.json"]) {
      const path = join(next, file);
      writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, "utf8")), week: 9 }));
    }
  }
  spyOn(process, "cwd").mockReturnValue(root);
  // The readers read the working folder on each call, so the spy points them at the temp folder.
  return (await import("./front-door/door-page")).default;
}

/* Opens one Topic from "More", as a manager who looks past the 3 Suggestions does. */
async function openTopic(name: string) {
  const [more] = await suggestionChips();
  if (more.getAttribute("aria-expanded") !== "true") fireEvent.click(more);
  fireEvent.click(
    within(await screen.findByRole("list", { name: "All Topics" })).getByRole("button", {
      name: new RegExp(`^${name}`),
    }),
  );
  return screen.findAllByRole("article", { name });
}

describe("the Thread of Lil Fridge", () => {
  it("keeps one Thread per team, so a change of Your team and a change back shows the first Thread again (AT-3)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    await openTopic("Week recap");
    const pickTeam = async (from: string, to: string) => {
      fireEvent.click(screen.getByRole("button", { name: `Your team: ${from}. Change the team` }));
      fireEvent.click(
        within(await screen.findByRole("dialog", { name: "Which team is yours?" })).getByRole(
          "radio",
          { name: new RegExp(to) },
        ),
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 3000 });
    };

    await pickTeam("Lil Fridge", "Bo Girds");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Ask about Bo Girds");
    expect(
      within(screen.getByRole("region", { name: "Thread" })).queryAllByRole("article"),
    ).toHaveLength(0);

    await pickTeam("Bo Girds", "Lil Fridge");
    const articles = within(screen.getByRole("region", { name: "Thread" })).getAllByRole("article");
    expect(articles.map((article) => article.getAttribute("aria-label"))).toEqual(["Week recap"]);
    expect(articles[0].textContent).toContain("Read the full report");
  });

  it("keeps each question and its Answer whole in the Thread, as a plain chat with no fold (AT-30)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    await openTopic("Week recap");
    await openTopic("Power rankings");
    await openTopic("Playoff race");
    const articles = within(screen.getByRole("region", { name: "Thread" })).getAllByRole("article");
    expect(articles.map((article) => article.getAttribute("aria-label"))).toEqual([
      "Week recap",
      "Power rankings",
      "Playoff race",
    ]);
    for (const article of articles) {
      // Each Answer keeps its question bubble, its card, and its link, and nothing in it opens or closes.
      expect(
        within(article).getByText(article.getAttribute("aria-label")!, { selector: "p" }),
      ).toBeTruthy();
      expect(article.querySelector(".door-sheen")).not.toBeNull();
      expect(within(article).getByRole("link", { name: "Read the full report" })).toBeTruthy();
      expect(article.querySelector("[aria-expanded]")).toBeNull();
    }
  });

  it("scrolls each new question to its top under the Thread header, and leaves the older Answers in place (AT-31)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    // jsdom does no layout and has no scrollIntoView, so the test records each element that asks to scroll.
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    onTestFinished(() => {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    });
    render(<HomePage />);
    // The page asks for the scroll in the postRender step of the next motion frame, after the Answer renders. A find of
    // the Answer can return before that frame, so the test waits for each scroll before it reads the record.
    const [recap] = await openTopic("Week recap");
    await waitFor(() => expect(scrolled).toContain(recap));
    scrolled.length = 0;

    const [rankings] = await openTopic("Power rankings");
    expect(within(screen.getByRole("region", { name: "Thread" })).getAllByRole("article")).toEqual([
      recap,
      rankings,
    ]);
    await waitFor(() => expect(scrolled.at(-1)).toBe(rankings));
    expect(scrolled).not.toContain(recap);
    expect(rankings.className).toContain("scroll-mt-door-under-head");
    expect(
      within(recap).getByRole("link", { name: "Read the full report" }).getAttribute("href"),
    ).toBe("/2026/week-08/");
  });

  it("gives the Thread header a solid page color, so no scrolled Answer shows through it (AT-26)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    await openTopic("Week recap");
    const classes = screen.getByRole("banner", { name: "Thread header" }).className.split(/\s+/);
    // A see-through fill such as bg-page/90, or a blur that only frosts it, lets the user bubble show under Clear.
    expect(classes).toContain("bg-page");
    expect(classes.filter((name) => name.startsWith("bg-page/"))).toEqual([]);
    expect(classes.filter((name) => name.startsWith("backdrop-"))).toEqual([]);
  });

  it("keeps the Thread after a closed tab on the same day (AT-32)", async () => {
    onDay("2026-11-11T12:00:00");
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    await openTopic("Week recap");
    await openTopic("Power rankings");

    // A closed tab drops the page. The store of the browser stays.
    cleanup();
    onDay("2026-11-11T21:00:00");
    render(<HomePage />);
    await screen.findByRole("heading", { level: 1, name: "Ask about Lil Fridge" });
    const articles = within(screen.getByRole("region", { name: "Thread" })).getAllByRole("article");
    expect(articles.map((article) => article.getAttribute("aria-label"))).toEqual([
      "Week recap",
      "Power rankings",
    ]);
    // A kept Answer shows whole after the reload, as it rendered before.
    expect(within(articles[0]).getByRole("link", { name: "Read the full report" })).toBeTruthy();
    expect(articles[0].querySelector("[aria-expanded]")).toBeNull();
  });

  it("starts an empty Thread when a rebuild publishes a later latest week (AT-33)", async () => {
    localStorage.setItem("cpc.your-team", "3");
    const WeekEight = await homeOfClient("cpc");
    render(<WeekEight />);
    await openTopic("Week recap");
    await openTopic("Power rankings");
    expect(
      within(screen.getByRole("region", { name: "Thread" })).getAllByRole("article"),
    ).toHaveLength(2);

    // The Tuesday build publishes week 9.
    cleanup();
    const WeekNine = await homeOfClient("cpc", { nextWeek: true });
    render(<WeekNine />);
    await screen.findByRole("heading", { level: 1, name: "Ask about Lil Fridge" });
    expect(within(screen.getByRole("region", { name: "Thread" })).getByText(/Week 9/)).toBeTruthy();
    expect(
      within(screen.getByRole("region", { name: "Thread" })).queryAllByRole("article"),
    ).toHaveLength(0);
  });

  it("empties the Thread at once on Clear, with no confirm, and keeps the opened Topics off the Suggestions (AT-36)", async () => {
    onDay("2026-11-11T12:00:00");
    localStorage.setItem("cpc.your-team", "3");
    const confirm = spyOn(window, "confirm");
    render(<HomePage />);
    const rankings = (await suggestionChips()).find((chip) =>
      chip.getAttribute("aria-label")?.startsWith("Power rankings"),
    )!;
    // The first tap shows the fact, and the second tap opens the Topic.
    fireEvent.click(rankings);
    fireEvent.click(rankings);
    await openTopic("Week recap");
    expect(
      within(screen.getByRole("region", { name: "Thread" })).getAllByRole("article"),
    ).toHaveLength(2);

    fireEvent.click(
      within(screen.getByRole("banner", { name: "Thread header" })).getByRole("button", {
        name: "Clear",
      }),
    );
    expect(
      within(screen.getByRole("region", { name: "Thread" })).queryAllByRole("article"),
    ).toHaveLength(0);
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    // A chip that left the row fades out first, so the check waits for the row to settle.
    await waitFor(
      async () => {
        const labels = (await suggestionChips()).map((chip) => chip.getAttribute("aria-label"));
        expect(labels).toHaveLength(4);
        expect(labels).not.toContainEqual(expect.stringMatching(/^(Power rankings|Week recap)/));
      },
      { timeout: 3000 },
    );

    // The Thread stays empty after a reload.
    cleanup();
    render(<HomePage />);
    await screen.findByRole("heading", { level: 1, name: "Ask about Lil Fridge" });
    expect(
      within(screen.getByRole("region", { name: "Thread" })).queryAllByRole("article"),
    ).toHaveLength(0);
  });
});

describe("a version 1 topics.json", () => {
  it("renders each league Topic Answer as before, with its stats, rows, and text, and no block (AT-41)", async () => {
    // The fixed copy of week 8 of cpc is a file of version 1, written before any Topic had a block.
    const file = JSON.parse(
      readFileSync(
        join(
          __dirname,
          "..",
          "fixtures",
          "sites",
          "cpc",
          "public",
          "2026",
          "week-08",
          "topics.json",
        ),
        "utf8",
      ),
    );
    expect(file.schema_version).toBe(1);
    const answers: {
      topic: string;
      stats: unknown[];
      rows: { label: string; value: string }[];
      text: string[];
    }[] = file.teams["3"];
    expect(answers.some((answer) => "block" in answer)).toBe(false);
    localStorage.setItem("cpc.your-team", "3");
    render(<HomePage />);
    fireEvent.click((await suggestionChips())[0]);
    fireEvent.click(
      within(await screen.findByRole("list", { name: "All Topics" })).getByRole("button", {
        name: /^Your last matchup/,
      }),
    );
    const answer = await screen.findByRole("article", { name: "Your last matchup" });
    const want = answers.find((item) => item.topic === "last_matchup")!;
    const rows = within(answer).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual(
      want.rows.map((row) => expect.stringContaining(row.label)),
    );
    expect(rows[1].textContent).toContain(want.rows[1].value);
    expect(answer.textContent).toContain(want.text[0]);
    expect(answer.querySelector("[data-block]")).toBeNull();
  });
});
