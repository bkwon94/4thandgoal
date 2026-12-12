import { describe, expect, it } from "bun:test";
import {
  blankValueTexts,
  internalNameTexts,
  outOfRangeRecordOrPercentTexts,
  showsOneHeading,
  titleMatchesWeek,
  rawErrorTexts,
  type PageText,
} from "./text";

const page = (fields: Partial<PageText>): PageText => ({
  url: "http://127.0.0.1:4173/",
  title: "The Weekly",
  texts: [],
  headings: ["The Weekly"],
  ...fields,
});

describe("blankValueTexts", () => {
  it("finds undefined, NaN, or null as a whole word, with case", () => {
    expect(
      blankValueTexts(page({ texts: ["Score NaN", "12-14", "Team undefined", "null"] })),
    ).toEqual(["Score NaN", "Team undefined", "null"]);
  });

  it("passes a word that only holds one of them, or a different case", () => {
    expect(
      blankValueTexts(page({ texts: ["Nullify the deal", "nan", "Null and void", "nullable"] })),
    ).toEqual([]);
  });
});

describe("internalNameTexts", () => {
  it("finds rival words and internal names as a whole word, in any case", () => {
    expect(
      internalNameTexts(
        page({
          texts: [
            "another rival",
            "Rivals week",
            "A RIVALRY game",
            "Ask Jev",
            "The advisor says",
            "Finder",
            "Open the front door",
          ],
        }),
      ),
    ).toHaveLength(7);
  });

  it("passes a word that only holds one of them", () => {
    expect(
      internalNameTexts(
        page({
          texts: ["Unrivaled", "Pathfinder", "front-doorstep", "Jevon Holland", "the manager"],
        }),
      ),
    ).toEqual([]);
  });
});

describe("outOfRangeRecordOrPercentTexts", () => {
  it("finds a negative record, a negative percent, and a percent above 100", () => {
    expect(
      outOfRangeRecordOrPercentTexts(
        page({ texts: ["-3 wins", "\u{2212}1 losses", "(-1-4)", "-5% likely", "120% likely"] }),
      ),
    ).toEqual(["-3 wins", "\u{2212}1 losses", "(-1-4)", "-5% likely", "120% likely"]);
  });

  it("passes a negative box score, because a player or a defense can score below zero", () => {
    expect(
      outOfRangeRecordOrPercentTexts(
        page({ texts: ["-2.7", "-0.2", "Score \u{2212}2.5", "DEF -3"] }),
      ),
    ).toEqual([]);
  });

  it("passes a margin with a plus, a record, a date, a range, and a percent up to 100", () => {
    expect(
      outOfRangeRecordOrPercentTexts(
        page({
          texts: [
            "+10.41",
            "12-14",
            "2026-11-21",
            "Weeks 1-3",
            "100%",
            "8% likely",
            "0%",
            "Week 9 - 13",
          ],
        }),
      ),
    ).toEqual([]);
  });
});

describe("showsOneHeading", () => {
  it("holds for one visible h1 with text", () => {
    expect(
      showsOneHeading(page({ url: "http://127.0.0.1:4173/managers/", headings: ["Managers"] })),
    ).toBe(true);
  });

  it("fails for two h1, no h1, or an empty h1", () => {
    for (const headings of [["Week 13", "Week 13 again"], [], [""]])
      expect(showsOneHeading(page({ url: "http://127.0.0.1:4173/2026/week-13/", headings }))).toBe(
        false,
      );
  });

  it("exempts the page /, with a query or a hash too", () => {
    for (const url of [
      "http://127.0.0.1:4173/",
      "http://127.0.0.1:4173/?team=3",
      "http://127.0.0.1:4173/#tour",
    ])
      expect(showsOneHeading(page({ url, headings: [] }))).toBe(true);
  });
});

describe("titleMatchesWeek", () => {
  it("holds when the title names the week of the URL", () => {
    expect(
      titleMatchesWeek(
        page({ url: "http://127.0.0.1:4173/2026/week-13/", title: "Week 13 | The Weekly" }),
      ),
    ).toBe(true);
    expect(
      titleMatchesWeek(
        page({ url: "http://127.0.0.1:4173/2026/week-09/", title: "Week 9 | The Weekly" }),
      ),
    ).toBe(true);
  });

  it("fails when the title names another week, or no week", () => {
    expect(
      titleMatchesWeek(page({ url: "http://127.0.0.1:4173/2026/week-13/", title: "Week 12" })),
    ).toBe(false);
    expect(
      titleMatchesWeek(page({ url: "http://127.0.0.1:4173/2026/week-13/", title: "Week 130" })),
    ).toBe(false);
    expect(
      titleMatchesWeek(page({ url: "http://127.0.0.1:4173/2026/week-13/", title: "The Weekly" })),
    ).toBe(false);
  });

  it("holds on a page that is not a week page", () => {
    expect(
      titleMatchesWeek(page({ url: "http://127.0.0.1:4173/managers/", title: "Week 12" })),
    ).toBe(true);
    expect(
      titleMatchesWeek(page({ url: "http://127.0.0.1:4173/midseason/2026/", title: "Midseason" })),
    ).toBe(true);
  });
});

describe("rawErrorTexts", () => {
  it("finds an error class with a colon, a traceback, a raw body, a status, and a stack line", () => {
    const raw = [
      "TypeError: x is not a function",
      "ValueError: bad week",
      "Traceback (most recent call last):",
      '{"detail":"Not Found"}',
      "Internal Server Error",
      "Service Unavailable",
      "Failed to fetch",
      "NetworkError when attempting to fetch resource.",
      "HTTP 503",
      "status 404",
      "at render (app.js:12:7)",
      'File "/app/main.py", line 4, in grade',
    ];
    expect(rawErrorTexts(page({ texts: raw }))).toEqual(raw);
  });

  it("passes the plain error copy of the site", () => {
    expect(
      rawErrorTexts(
        page({
          texts: [
            "The question did not go through. Ask again.",
            "The API did not answer. Try again.",
            "Errors: 0",
            "Look at the 503 yards",
          ],
        }),
      ),
    ).toEqual([]);
  });
});
