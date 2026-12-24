import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import { Profiler } from "react";
import { StageLines } from "./stage-lines";

const LINES = ["Line one", "Line two", "Line three", "Line four"];

const BOX_PX = 300;
const CHAR_PX = 10;
const FITS = "A line that fits in the box";
const LONG = "Checking Bhayshul Tuten's depth at running back";

function layOut() {
  const client = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth")!;
  const scroll = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth")!;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("t-think") ? BOX_PX : 0;
    },
  });
  Object.defineProperty(Element.prototype, "scrollWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("t-think-text")
        ? (this.textContent ?? "").length * CHAR_PX
        : 0;
    },
  });
  return () => {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", client);
    Object.defineProperty(Element.prototype, "scrollWidth", scroll);
  };
}

function live(container: HTMLElement): HTMLElement {
  const texts = container.querySelectorAll<HTMLElement>(".t-think-text");
  return texts[texts.length - 1];
}

function shown(container: HTMLElement): string {
  const texts = container.querySelectorAll(".t-think-text");
  return texts[texts.length - 1].textContent ?? "";
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe("StageLines", () => {
  it("shows the first line, and the next line after each 2.5 s", () => {
    const { container } = render(<StageLines lines={LINES} />);
    expect(shown(container)).toBe("Line one");
    act(() => void jest.advanceTimersByTime(2500));
    expect(shown(container)).toBe("Line two");
    act(() => void jest.advanceTimersByTime(2500));
    expect(shown(container)).toBe("Line three");
  });

  it("shows 4 different lines in 10 s", () => {
    const { container } = render(<StageLines lines={LINES} />);
    const seen = new Set([shown(container)]);
    for (let i = 0; i < 4; i++) {
      act(() => void jest.advanceTimersByTime(2500));
      seen.add(shown(container));
    }
    expect(seen.size).toBe(4);
  });

  it("starts again at line 2 after the last line", () => {
    const { container } = render(<StageLines lines={LINES} />);
    const order: string[] = [];
    for (let i = 0; i < 6; i++) {
      act(() => void jest.advanceTimersByTime(2500));
      order.push(shown(container));
    }
    expect(order).toEqual([
      "Line two",
      "Line three",
      "Line four",
      "Line two",
      "Line three",
      "Line four",
    ]);
  });

  it("makes one render for each new line", () => {
    const renders: string[] = [];
    render(
      <Profiler id="lines" onRender={(_, phase) => renders.push(phase)}>
        <StageLines lines={LINES} />
      </Profiler>,
    );
    renders.length = 0;
    act(() => void jest.advanceTimersByTime(2500));
    expect(renders).toHaveLength(1);
  });

  it("marks its box as steady, so the mesh does not settle for a new line", () => {
    const { container } = render(<StageLines lines={LINES} />);
    expect(container.firstElementChild?.hasAttribute("data-mesh-steady")).toBe(true);
  });

  it("hides every line from a screen reader", () => {
    const { container } = render(<StageLines lines={LINES} />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    act(() => void jest.advanceTimersByTime(2500));
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  });

  it("sets each line at text-body, one step smaller than text-lead", () => {
    const { container } = render(<StageLines lines={LINES} />);
    const box = container.firstElementChild!;
    expect(box.classList.contains("text-body")).toBe(true);
    expect(box.classList.contains("text-lead")).toBe(false);
  });

  describe("in a box of 300 px", () => {
    let putBack: () => void;
    beforeEach(() => {
      putBack = layOut();
    });
    afterEach(() => putBack());

    it("scrolls a line wider than the box from right to left until its end is in view", () => {
      const { container } = render(<StageLines lines={[LONG, FITS]} />);
      const line = live(container);
      expect(line.classList.contains("is-scroll")).toBe(true);
      expect(line.style.getPropertyValue("--think-scroll")).toBe("-170px");
    });

    it("ends the scroll inside the 2.5 s of the line, with time to read the end", () => {
      const { container } = render(<StageLines lines={[LONG, FITS]} />);
      const line = live(container);
      const delay = parseInt(line.style.getPropertyValue("--think-scroll-delay"), 10);
      const time = parseInt(line.style.getPropertyValue("--think-scroll-time"), 10);
      expect(delay).toBeGreaterThanOrEqual(400);
      expect(delay + time).toBeLessThanOrEqual(2500 - 500);
    });

    it("does not move a line that fits", () => {
      const { container } = render(<StageLines lines={[FITS, LONG]} />);
      const line = live(container);
      expect(line.classList.contains("is-scroll")).toBe(false);
      expect(line.style.getPropertyValue("--think-scroll")).toBe("");
    });

    it("measures each new line, so a long line scrolls and the next line that fits stays still", () => {
      const { container } = render(<StageLines lines={[LONG, FITS]} />);
      expect(live(container).classList.contains("is-scroll")).toBe(true);
      act(() => void jest.advanceTimersByTime(2500));
      expect(live(container).textContent).toBe(FITS);
      expect(live(container).classList.contains("is-scroll")).toBe(false);
    });

    it("makes one render for a new line that scrolls, and still scrolls it", () => {
      const renders: string[] = [];
      const { container } = render(
        <Profiler id="lines" onRender={(_, phase) => renders.push(phase)}>
          <StageLines lines={[FITS, LONG]} />
        </Profiler>,
      );
      renders.length = 0;
      act(() => void jest.advanceTimersByTime(2500));
      expect(renders).toHaveLength(1);
      expect(live(container).classList.contains("is-scroll")).toBe(true);
      expect(live(container).style.getPropertyValue("--think-scroll")).toBe("-170px");
    });

    it("keeps the outgoing long line at its end, so it leaves from where the reader saw it", () => {
      const { container } = render(<StageLines lines={[LONG, FITS]} />);
      act(() => void jest.advanceTimersByTime(2500));
      const leaving = container.querySelector<HTMLElement>(".t-think-text.is-exit")!;
      expect(leaving.textContent).toBe(LONG);
      expect(leaving.style.getPropertyValue("translate")).toBe("-170px 0");
    });
  });

  describe("with a list of one line", () => {
    it("holds the line past 2.5 s until the caller sends the next line", () => {
      const { container } = render(<StageLines lines={["1 of 5 · Reading every team"]} />);
      act(() => void jest.advanceTimersByTime(20_000));
      expect(shown(container)).toBe("1 of 5 · Reading every team");
      expect(container.querySelector(".t-think-text.is-exit")).toBeNull();
    });

    it("swaps to the next line with the same motion as a timed line", () => {
      const { container, rerender } = render(
        <StageLines lines={["1 of 5 · Reading every team"]} />,
      );
      rerender(<StageLines lines={["2 of 5 · Looking for players who fit"]} />);
      expect(container.querySelector(".t-think-text.is-exit")?.textContent).toBe(
        "1 of 5 · Reading every team",
      );
      expect(live(container).textContent).toBe("2 of 5 · Looking for players who fit");
      expect(live(container).classList.contains("is-enter-start")).toBe(true);
      act(() => void jest.advanceTimersByTime(250));
      expect(container.querySelector(".t-think-text.is-exit")).toBeNull();
      expect(live(container).classList.contains("is-enter-start")).toBe(false);
    });

    it("does not swap when the caller sends the same line again", () => {
      const { container, rerender } = render(
        <StageLines lines={["1 of 5 · Reading every team"]} />,
      );
      rerender(<StageLines lines={["1 of 5 · Reading every team"]} />);
      expect(container.querySelector(".t-think-text.is-exit")).toBeNull();
    });
  });

  it("shimmers the line with motion on", () => {
    const { container } = render(<StageLines lines={LINES} />);
    expect(container.querySelector(".t-think-text.is-still")).toBeNull();
  });
});
