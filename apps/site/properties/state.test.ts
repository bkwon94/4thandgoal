import { describe, expect, it } from "bun:test";
import {
  backReturns,
  isBusy,
  isCloseControl,
  keptRosterId,
  leftByLink,
  reloadKeeps,
  reloadSettles,
  showsMoreThanOneDialog,
  showsOtherTeam,
  shownTeams,
  waitsOnClose,
  type PageState,
  type TeamView,
} from "./state";

const NAMES = { "1": "The Blue Tent", "3": "Lil Fridge", "4": "Lil Fridge Two" };

const team = (fields: Partial<TeamView>): TeamView => ({
  kept: null,
  names: NAMES,
  shown: [],
  ...fields,
});

const state = (fields: Partial<PageState>): PageState => ({
  url: "http://127.0.0.1:4173/",
  busy: [],
  dialogs: [],
  closeClick: null,
  team: team({}),
  ...fields,
});

const linkClick = {
  Click: {
    fingerprint: {
      testId: null,
      id: null,
      role: "link",
      accessibleName: "Standings",
      tag: "a",
      href: "/standings/",
      nameAttr: null,
      placeholder: null,
      inputType: null,
      textContent: "Standings",
      structuralPath: null,
    },
    point: { x: 10, y: 10 },
  },
};

describe("isBusy", () => {
  it("holds while one part is busy", () => {
    expect(isBusy(state({ busy: ['<button> "Grading…"'] }))).toBe(true);
    expect(isBusy(state({}))).toBe(false);
  });
});

describe("isCloseControl", () => {
  it("knows each close control of a sheet", () => {
    for (const name of [
      "Close",
      "Close the menu",
      "Close the replay",
      "Not now",
      "Done",
      "Done (2)",
    ])
      expect(isCloseControl(name)).toBe(true);
  });

  it("passes a control that only starts like one", () => {
    for (const name of ["Closed", "Close the trade", "Not nowhere", "Doneness", "Continue"])
      expect(isCloseControl(name)).toBe(false);
  });
});

describe("waitsOnClose", () => {
  it("holds while the sheet of a close click still shows", () => {
    expect(waitsOnClose(state({ closeClick: { control: "Close", open: true } }))).toBe(true);
  });

  it("passes a closed sheet, and a page with no close click", () => {
    expect(waitsOnClose(state({ closeClick: { control: "Close", open: false } }))).toBe(false);
    expect(waitsOnClose(state({}))).toBe(false);
  });
});

describe("shownTeams", () => {
  it("gives the longest known name that each shown text holds", () => {
    expect(
      shownTeams(
        team({
          shown: ["Your team: The Blue Tent. Change the team", "Your team Lil Fridge Two 6-7 12%"],
        }),
      ),
    ).toEqual(["The Blue Tent", "Lil Fridge Two"]);
  });

  it("gives the whole text when it holds no known name", () => {
    expect(shownTeams(team({ shown: ["Your team Bo Girds"] }))).toEqual(["Your team Bo Girds"]);
  });
});

describe("keptRosterId", () => {
  it("reads a bare roster id and the team of a value with its season", () => {
    expect(keptRosterId("3")).toBe("3");
    expect(keptRosterId(JSON.stringify({ season: 2027, team: 3 }))).toBe("3");
  });

  it("reads no value and a bad value as no roster id", () => {
    expect(keptRosterId(null)).toBeNull();
    expect(keptRosterId("abc")).toBeNull();
    expect(keptRosterId(JSON.stringify({ season: 2027 }))).toBeNull();
  });
});

describe("showsOtherTeam", () => {
  it("finds a shown team that is not the kept team", () => {
    expect(showsOtherTeam(team({ kept: "1", shown: ["Your team Lil Fridge"] }))).toBe(true);
    expect(showsOtherTeam(team({ kept: "3", shown: ["Your team Lil Fridge Two"] }))).toBe(true);
  });

  it("passes the kept team on each place", () => {
    expect(
      showsOtherTeam(
        team({
          kept: "1",
          shown: ["Your team: The Blue Tent. Change the team", "Your team The Blue Tent"],
        }),
      ),
    ).toBe(false);
  });

  it("passes a page with no pick, no shown team, or a kept team of no known name", () => {
    expect(showsOtherTeam(team({ shown: ["Your team Lil Fridge"] }))).toBe(false);
    expect(showsOtherTeam(team({ kept: "1" }))).toBe(false);
    expect(showsOtherTeam(team({ kept: "9", shown: ["Your team Lil Fridge"] }))).toBe(false);
  });
});

describe("reloadKeeps", () => {
  const before = state({
    url: "http://127.0.0.1:4173/sim/",
    team: team({ shown: ["Your team The Blue Tent"] }),
  });

  it("holds when the reload shows the same URL and the same team", () => {
    expect(
      reloadKeeps(
        before,
        state({ ...before, team: team({ shown: ["Your team The Blue Tent 7-6"] }) }),
      ),
    ).toBe(true);
  });

  it("fails when the reload drops the team, shows another team, or moves the URL", () => {
    expect(reloadKeeps(before, state({ url: before.url }))).toBe(false);
    expect(
      reloadKeeps(
        before,
        state({ url: before.url, team: team({ shown: ["Your team Lil Fridge"] }) }),
      ),
    ).toBe(false);
    expect(reloadKeeps(before, state({ ...before, url: "http://127.0.0.1:4173/" }))).toBe(false);
  });

  it("holds for a page with no team before the reload", () => {
    expect(reloadKeeps(state({}), state({ team: team({ shown: ["Your team Lil Fridge"] }) }))).toBe(
      true,
    );
  });
});

describe("reloadSettles", () => {
  const before = state({ team: team({ kept: "1", shown: ["Your team The Blue Tent"] }) });
  const undrawn = state({ team: team({ kept: "1" }) });
  const scroll = { ScrollDown: { origin: { x: 195, y: 330 }, distance: 330 } };

  it("ends the wait when the driver clicks a link before the page draws the team", () => {
    const window = [
      [undrawn, "Reload"],
      [undrawn, linkClick],
      [undrawn, linkClick],
    ] as const;
    expect(window.some(([after, action]) => reloadSettles(before, after, action))).toBe(true);
  });

  it("ends the wait when the driver leaves by Back or Forward", () => {
    expect(reloadSettles(before, undrawn, "Back")).toBe(true);
    expect(reloadSettles(before, undrawn, "Forward")).toBe(true);
  });

  it("holds the wait on a second reload", () => {
    expect(reloadSettles(before, undrawn, "Reload")).toBe(false);
  });

  it("fails a reload that draws another team or no team with no link, Back, or Forward", () => {
    const window = [
      [undrawn, "Reload"],
      [undrawn, scroll],
      [state({ team: team({ kept: "1", shown: ["Your team Lil Fridge"] }) }), scroll],
      [undrawn, scroll],
    ] as const;
    expect(window.some(([after, action]) => reloadSettles(before, after, action))).toBe(false);
  });
});

describe("showsMoreThanOneDialog", () => {
  it("holds with two open dialogs", () => {
    expect(showsMoreThanOneDialog(state({ dialogs: ["Menu", "League Passphrase"] }))).toBe(true);
    expect(showsMoreThanOneDialog(state({ dialogs: ["Menu"] }))).toBe(false);
  });
});

describe("leftByLink", () => {
  it("holds when a click on a link moves to another page", () => {
    expect(
      leftByLink(linkClick, "http://127.0.0.1:4173/", "http://127.0.0.1:4173/standings/"),
    ).toBe(true);
  });

  it("passes a link to a place on the same page, a click on a button, and another action", () => {
    expect(leftByLink(linkClick, "http://127.0.0.1:4173/", "http://127.0.0.1:4173/#race")).toBe(
      false,
    );
    const buttonClick = {
      Click: { ...linkClick.Click, fingerprint: { ...linkClick.Click.fingerprint, tag: "button" } },
    };
    expect(
      leftByLink(buttonClick, "http://127.0.0.1:4173/", "http://127.0.0.1:4173/standings/"),
    ).toBe(false);
    expect(leftByLink("Reload", "http://127.0.0.1:4173/", "http://127.0.0.1:4173/standings/")).toBe(
      false,
    );
    expect(leftByLink(null, "http://127.0.0.1:4173/", "http://127.0.0.1:4173/standings/")).toBe(
      false,
    );
  });
});

describe("backReturns", () => {
  it("holds when Back shows the URL before the link", () => {
    expect(backReturns("Back", "http://127.0.0.1:4173/", "http://127.0.0.1:4173/")).toBe(true);
  });

  it("fails when Back shows another URL", () => {
    expect(backReturns("Back", "http://127.0.0.1:4173/a/", "http://127.0.0.1:4173/")).toBe(false);
  });

  it("passes each action other than Back", () => {
    expect(backReturns("Reload", "http://127.0.0.1:4173/a/", "http://127.0.0.1:4173/")).toBe(true);
  });
});
