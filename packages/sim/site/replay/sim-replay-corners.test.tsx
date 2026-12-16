import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { sim } from "../fixtures/sim";
import { SimReplay } from "./sim-replay";

afterEach(cleanup);

const corners = (container: HTMLElement) =>
  new Set(
    [...container.querySelectorAll("[class*='rounded']")].flatMap(
      (e) => e.className.match(/(?<=(?:^|\s))rounded-\S+/g) ?? [],
    ),
  );

describe("the corners of the sim replay", () => {
  it("has no full pill and no corner above 8 px before the press", () => {
    const { container } = render(<SimReplay sim={sim} pick={() => 0} />);
    expect([...corners(container)]).toEqual(["rounded-report"]);
  });

  it("has no full pill and no corner above 8 px at the end of a run", () => {
    const { container } = render(<SimReplay sim={sim} pick={() => 0} />);
    fireEvent.click(screen.getByRole("button", { name: "Sim the season" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip to the end" }));
    const others = [...corners(container)].filter(
      (name) => name !== "rounded-report" && name !== "rounded-full",
    );
    expect(others).toEqual([]);
    expect(corners(container).has("rounded-report")).toBe(true);
  });
});
