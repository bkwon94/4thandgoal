import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, mock } from "bun:test";

const motion = { off: false };
mock.module("@cpc/design/hooks/use-motion-off", () => ({ useMotionOff: () => motion.off }));

const { FeedView, feedBlockSchema } = await import("./feed-block");

function recordedFeed() {
  const stream = readFileSync(
    join(__dirname, "..", "..", "fixtures", "free-answer", "moves-feed-week-6.sse"),
    "utf8",
  );
  const part = stream
    .split("\n")
    .filter((line) => line.startsWith("data: {"))
    .map((line) => JSON.parse(line.slice("data: ".length)))
    .find((chunk) => chunk.type === "data-block");
  return feedBlockSchema.parse(part.data);
}

afterEach(() => {
  motion.off = false;
});

afterEach(cleanup);

function moved(root: HTMLElement) {
  return [root, ...root.querySelectorAll<HTMLElement>("*")].filter((box) =>
    /blur\((?!0)|translate|scale/.test(`${box.style.filter} ${box.style.transform}`),
  );
}

describe("the transaction feed", () => {
  it("shows with no slide, no blur, and no growth of a bar under reduced motion", () => {
    motion.off = true;
    const { container } = render(<FeedView block={recordedFeed()} live />);
    expect(moved(container)).toEqual([]);
    expect(screen.getAllByRole("listitem").length).toBeGreaterThan(20);
  });

  it("grows each bar of the strip from its base and rises each row from a blur with motion on", () => {
    const { container } = render(<FeedView block={recordedFeed()} live />);
    const bars = [...screen.getByRole("img").querySelectorAll<HTMLElement>(".origin-bottom")];
    expect(bars).toHaveLength(8);
    expect(bars.every((bar) => /scaleY\(0\)/.test(bar.style.transform))).toBe(true);
    expect(moved(container).some((box) => /blur/.test(box.style.filter))).toBe(true);
  });

  it("marks the name of Your team in red with the word You on each of its waiver and free agent rows", () => {
    const { container } = render(<FeedView block={recordedFeed()} live={false} you="Bo Girds" />);
    const yours = [...container.querySelectorAll<HTMLElement>("[data-you]")];
    expect(yours).toHaveLength(4);
    for (const name of yours) {
      expect(name.textContent).toMatch(/^Bo Girds/);
      expect(name.className).toContain("text-accent-ink");
      expect(name.textContent).toContain("You");
    }
    const others = [...container.querySelectorAll<HTMLElement>(".font-semibold")].filter(
      (name) => !name.closest("[data-you]") && name.textContent?.startsWith("Lil Fridge"),
    );
    expect(others.length).toBeGreaterThan(0);
    for (const name of others) expect(name.className).not.toContain("text-accent");
  });

  it("marks Your side of a trade row in red and leaves the other side gray", () => {
    const { container } = render(
      <FeedView block={recordedFeed()} live={false} you="Return of T Mac" />,
    );
    const trade = [...container.querySelectorAll<HTMLElement>("li")].find((row) =>
      row.textContent?.includes("To Infinity and Bijan got"),
    )!;
    const yours = [...trade.querySelectorAll<HTMLElement>("[data-you]")];
    expect(yours).toHaveLength(1);
    expect(yours[0].textContent).toMatch(/^Return of T Mac/);
    expect(yours[0].className).toContain("text-accent-ink");
    const other = [...trade.querySelectorAll<HTMLElement>(".font-semibold")].find((name) =>
      name.textContent?.startsWith("To Infinity and Bijan"),
    )!;
    expect(other.className).not.toContain("text-accent");
  });

  it("marks no row when the reader has no team", () => {
    const { container } = render(<FeedView block={recordedFeed()} live={false} />);
    expect(container.querySelectorAll("[data-you]")).toHaveLength(0);
  });

  it("shows a kept feed at once, with no move", () => {
    const { container } = render(<FeedView block={recordedFeed()} live={false} />);
    expect(moved(container)).toEqual([]);
  });
});
