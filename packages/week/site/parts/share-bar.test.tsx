import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { ShareBar } from "./share-bar";

const matchMediaStub = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }) as unknown as MediaQueryList;

beforeEach(() => {
  spyOn(globalThis, "matchMedia").mockImplementation(matchMediaStub);
});
afterEach(() => cleanup());

// WARNING: Framer Motion uses happy-dom Element.animate as a Web Animation, so no inline middle value shows unless animate is deleted first.
const animate = Element.prototype.animate;
// WARNING: happy-dom IntersectionObserver never reports an entry, so the fill waits at 0 unless the test deletes the observer.
const observer = globalThis.IntersectionObserver;
beforeEach(() => {
  // @ts-expect-error The bar checks for the observer with typeof.
  delete globalThis.IntersectionObserver;
  // @ts-expect-error Framer Motion checks for an own property, so only a delete hides it.
  delete Element.prototype.animate;
});
afterEach(() => {
  Element.prototype.animate = animate;
  globalThis.IntersectionObserver = observer;
});

function scaleOf(fill: HTMLElement): number {
  const match = fill.style.transform.match(/scaleX\(([\d.e-]+)\)/);
  return match ? Number(match[1]) : 1;
}

describe("ShareBar", () => {
  it("is a named meter that reads its share as a percent (AT-34)", () => {
    render(<ShareBar share={62.5} tone="page" />);
    const meter = screen.getByRole("meter", { name: "Share of the points" });
    expect(meter.getAttribute("aria-valuenow")).toBe("62.5");
    expect(meter.getAttribute("aria-valuetext")).toBe("62.5%");
  });

  it("holds the full width and no scale in the static HTML, so a page with no script shows the bar at rest", () => {
    const html = renderToString(<ShareBar share={62.5} tone="page" />);
    expect(html).toContain("width:62.5%");
    expect(html).not.toContain("scale");
  });

  it("grows once from 0 to its full width with motion allowed", async () => {
    render(<ShareBar share={62.5} tone="page" />);
    const fill = screen.getByRole("meter").querySelector("[data-bar-fill]") as HTMLElement;
    expect(fill.style.width).toBe("62.5%");
    const samples: number[] = [];
    for (let at = 0; at <= 1000; at += 50) {
      samples.push(scaleOf(fill));
      await new Promise((done) => setTimeout(done, 50));
    }
    expect(samples[0]).toBeLessThan(0.1);
    samples
      .slice(1)
      .forEach((scale, index) => expect(scale).toBeGreaterThanOrEqual(samples[index]));
    expect(samples.at(-1)).toBe(1);
  });
});
