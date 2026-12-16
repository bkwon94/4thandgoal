import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { readFixtureSite } from "@/fixtures/sites";
import { clientValues } from "@/generated/client-values";
import "@cpc/design/ui/sheet-jsdom";

beforeEach(() => readFixtureSite("cpc"));

const builtFrontDoor = clientValues.frontDoor;

afterEach(() => {
  cleanup();
  clientValues.frontDoor = builtFrontDoor;
  localStorage.clear();
});

async function homeWithFlag(frontDoor: boolean) {
  clientValues.frontDoor = frontDoor;
  return (await import("./page")).default;
}

describe("the page at /", () => {
  it("is the home page of main with the front door off: the intro, the chapters, and no sheet of Your team", async () => {
    const Home = await homeWithFlag(false);
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(clientValues.copy.siteName);
    expect(screen.getByRole("region", { name: "Weekly Reports" })).toBeTruthy();
    expect(screen.queryByRole("dialog", { name: "Which team is yours?" })).toBeNull();
    expect(screen.queryByRole("form", { name: "Ask" })).toBeNull();
  });

  it("is the front door with the front door on: the sheet of Your team on a first visit, and no home chapter", async () => {
    const Home = await homeWithFlag(true);
    render(<Home />);
    expect(await screen.findByRole("dialog", { name: "Which team is yours?" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Weekly Reports" })).toBeNull();
  });
});
