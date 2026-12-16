import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { sim } from "../fixtures/sim";
import { SimReplay } from "./sim-replay";

afterEach(cleanup);

function playToEnd(avatars?: Record<string, string>) {
  const view = render(<SimReplay sim={sim} pick={() => 0} avatars={avatars} />);
  fireEvent.click(screen.getByRole("button", { name: "Sim the season" }));
  fireEvent.click(screen.getByRole("button", { name: "Skip to the end" }));
  return view.container.querySelector("[aria-label='Champion of This Run'] [data-avatar]")!;
}

describe("the avatar of the champion", () => {
  it("shows the avatar of the champion's team", () => {
    const avatars = Object.fromEntries(
      Array.from({ length: 12 }, (_, i) => [String(i + 1), `/2026/week-08/avatars/${i + 1}.jpg`]),
    );
    const img = playToEnd(avatars).querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toMatch(/^\/2026\/week-08\/avatars\/\d+\.jpg$/);
  });

  it("shows the default frame when the app passes no avatar", () => {
    expect(playToEnd().querySelector("img")).toBeNull();
  });
});
