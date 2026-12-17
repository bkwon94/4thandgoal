import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { readFixtureSite } from "@/fixtures/sites";
import HomePage from "./door-page";
import "@cpc/design/ui/sheet-jsdom";
import { pinTradesOpen } from "../../../test/trades-open";

beforeEach(() => readFixtureSite("norcal"));

const COPY = [
  {
    header: "Suggestions",
    line: "Picks for your team right now. Tap one to open it, or tap More for the full list.",
  },
  {
    header: "Ask",
    line: "Type any question about your team or your league, such as start or sit, a trade, or the playoff race.",
  },
  { header: "Your team", line: "Tap to see the league as another manager." },
  { header: "Menu", line: "Every page of the league lives here." },
];

beforeEach(() => {
  const style = document.createElement("style");
  style.textContent = '[data-slot="popover-content"][data-open] { display: block !important; }';
  document.head.append(style);
  return () => style.remove();
});

beforeEach(() => {
  readFixtureSite("norcal");
  localStorage.setItem("cpc.passphrase", "cornerstone-test");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

pinTradesOpen();

describe("the Tour of the norcal front door", () => {
  it("shows the same four Stops, copy, and counts after the pick of Bo Girds on a new browser (AT-6)", async () => {
    render(<HomePage />);
    const sheet = await screen.findByRole("dialog", { name: "Which team is yours?" });
    fireEvent.click(within(sheet).getByRole("radio", { name: /Bo Girds/ }));
    for (const [index, stop] of COPY.entries()) {
      const card = await screen.findByRole("dialog", { name: stop.header }, { timeout: 2000 });
      expect(within(card).getByText(stop.line)).toBeTruthy();
      expect(within(card).getByText(`${index + 1} of 4`)).toBeTruthy();
      fireEvent.click(
        within(card).getByRole("button", { name: index === COPY.length - 1 ? "Done" : "Next" }),
      );
    }
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: /^(Suggestions|Ask|Your team|Menu)$/ }),
      ).toBeNull(),
    );
    expect(JSON.parse(localStorage.getItem("cpc.your-team")!)).toEqual({ season: 2026, team: 7 });
  });
});
