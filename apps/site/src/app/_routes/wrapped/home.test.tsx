import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import "@cpc/design/ui/sheet-jsdom";
import { standInForAnimate } from "@cpc/design/ui/sheet-drag-jsdom";
import wrapped from "@cpc/wrapped/fixtures/cpc-2025.json";
import week17 from "../../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { getYourTeam, setYourTeam } from "@/app/front-door/your-team-store";
import { stubPhone } from "../../../../test/phone";
import { WrappedHomePage } from "./home";

const roots: string[] = [];
let putBack = () => {};
beforeEach(() => {
  stubPhone();
  putBack = standInForAnimate();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  spyOn(globalThis, "fetch").mockResolvedValue(Response.json(wrapped));
});
afterEach(() => {
  cleanup();
  putBack();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function finishedSeason() {
  const root = mkdtempSync(join(tmpdir(), "wrapped-home-"));
  roots.push(root);
  const files = { "2025/wrapped.json": wrapped, "2025/week-17/page.json": week17 };
  for (const [path, data] of Object.entries(files)) {
    const file = join(root, "public", path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, JSON.stringify(data));
  }
  spyOn(process, "cwd").mockReturnValue(root);
  render(<WrappedHomePage season="2025" />);
}

const YOURS = "Your 2025 Fantasy Season Wrapped";
const LEAGUE = "2025 Cornerstone League Wrapped";

describe("the Wrapped home", () => {
  it("shows the button of Your team and the button of the league, and no ask box", () => {
    finishedSeason();
    expect(screen.getByRole("button", { name: YOURS })).toBeTruthy();
    expect(screen.getByRole("button", { name: LEAGUE })).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.body.textContent).not.toMatch(/rival|Jev|Advisor|Finder|front door|Brian/i);
  });

  it("opens the league deck", () => {
    finishedSeason();
    fireEvent.click(screen.getByRole("button", { name: LEAGUE }));
    expect(window.location.search).toBe("?wrapped=league");
  });

  it("opens the deck of Your team with no team picker", () => {
    setYourTeam(6);
    finishedSeason();
    fireEvent.click(screen.getByRole("button", { name: YOURS }));
    expect(window.location.search).toBe("?wrapped=6");
    expect(screen.queryByRole("dialog", { name: "Which team is yours?" })).toBeNull();
  });

  it("opens the team picker first with no Your team, then the deck of the pick", async () => {
    finishedSeason();
    fireEvent.click(screen.getByRole("button", { name: YOURS }));
    const picker = await screen.findByRole("dialog", { name: "Which team is yours?" });
    expect(window.location.search).toBe("");
    fireEvent.click(within(picker).getByRole("radio", { name: /^Tet2 Holiday 8-6/ }));
    await waitFor(() => expect(window.location.search).toBe("?wrapped=8"), { timeout: 3000 });
    expect(getYourTeam()).toBe(8);
  });
});
