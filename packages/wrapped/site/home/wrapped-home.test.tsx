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

  it("keeps the outline year of the brand button out of the text, as a part of its own", () => {
    const { container } = renderHome(null);
    const mark = container.querySelector(".wr-tile-mark");
    expect(mark?.textContent).toBe("2025");
    expect(mark?.closest(".wr-tile-art")).not.toBeNull();
  });
});
