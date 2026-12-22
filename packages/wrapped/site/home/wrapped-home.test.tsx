import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { WrappedHome } from "./wrapped-home";

afterEach(cleanup);

const renderHome = (yourTeam: { name: string; avatar: string | null } | null) =>
  render(
    <WrappedHome
      season={2025}
      leagueName=" Cornerstone League "
      yourTeam={yourTeam}
      onYours={() => {}}
      onLeague={() => {}}
    />,
  );

describe("WrappedHome", () => {
  it("names the league button and the label with the league name, with no space at either end", () => {
    renderHome(null);
    expect(screen.getByRole("button", { name: "2025 Cornerstone League Wrapped" })).toBeTruthy();
    expect(screen.getByText("Cornerstone League").textContent).toBe("Cornerstone League");
  });

  it("shows the initials of Your team with no avatar, never a blank circle", () => {
    const { container } = renderHome({ name: "Tet2 Holiday", avatar: null });
    expect(container.querySelector("[data-initials]")?.textContent).toBe("TH");
    expect(container.querySelector("img")).toBeNull();
  });

  it("shows the avatar of Your team", () => {
    const { container } = renderHome({
      name: "Tet2 Holiday",
      avatar: "/2025/week-17/avatars/8.webp",
    });
    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      "/2025/week-17/avatars/8.webp",
    );
  });

  it("draws the outline year in the CSS of its own box, so the readability floor reads no text in it", () => {
    const { container } = renderHome(null);
    const art = container.querySelector("button[data-ground=brand] .wr-tile-art")!;
    expect(art.getAttribute("data-mark")).toBe("2025");
    expect(art.textContent).toBe("");
  });

  it("puts the glow in the art of a hero, hidden from a screen reader, not in a pseudo element", () => {
    const { container } = renderHome(null);
    const glow = container.querySelector(
      'section.wr-home > [aria-hidden="true"] > [data-hero-art="texture"]',
    );
    expect(glow).not.toBeNull();
  });
});
