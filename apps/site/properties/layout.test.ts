import { describe, expect, it } from "bun:test";
import {
  brokenImages,
  coveredButtons,
  overlappingLines,
  scrollsSideways,
  type PageLayout,
  type TextLine,
} from "./layout";

const layout = (fields: Partial<PageLayout>): PageLayout => ({
  lines: [],
  scrollWidth: 1024,
  clientWidth: 1024,
  images: [],
  buttons: [],
  ...fields,
});

const line = (owner: number, top: number, left: number, width = 100, height = 20): TextLine => ({
  owner,
  top,
  bottom: top + height,
  left,
  right: left + width,
});

describe("overlappingLines", () => {
  it("finds two lines of two texts that share more than 2 px on each axis", () => {
    const first = line(0, 100, 10);
    const second = line(1, 110, 60);
    expect(overlappingLines([second, line(2, 300, 10), first])).toEqual([first, second]);
  });

  it("passes two lines of one text, and two texts that touch by 2 px or less", () => {
    expect(overlappingLines([line(0, 100, 10), line(0, 105, 10)])).toBeNull();
    expect(overlappingLines([line(0, 100, 10), line(1, 118, 10)])).toBeNull();
    expect(overlappingLines([line(0, 100, 10), line(1, 100, 108)])).toBeNull();
  });

  it("passes a line of 2 px or less on an axis, as a clipped text", () => {
    expect(overlappingLines([line(0, 100, 10), line(1, 105, 10, 100, 2)])).toBeNull();
    expect(overlappingLines([line(0, 100, 10), line(1, 105, 10, 2, 20)])).toBeNull();
  });
});

describe("scrollsSideways", () => {
  it("holds when the page is wider than its viewport", () => {
    expect(scrollsSideways(layout({ scrollWidth: 2000, clientWidth: 1024 }))).toBe(true);
  });

  it("passes a page that fits, or that is 1 px wider from the round of a subpixel", () => {
    expect(scrollsSideways(layout({ scrollWidth: 1024, clientWidth: 1024 }))).toBe(false);
    expect(scrollsSideways(layout({ scrollWidth: 1025, clientWidth: 1024 }))).toBe(false);
  });
});

describe("brokenImages", () => {
  it("finds a loaded image with no pixels", () => {
    const broken = { src: "data:image/png;base64,AAAA", complete: true, naturalWidth: 0 };
    expect(
      brokenImages(
        layout({ images: [broken, { src: "/headshot.png", complete: true, naturalWidth: 96 }] }),
      ),
    ).toEqual([broken]);
  });

  it("passes an image that still loads", () => {
    expect(
      brokenImages(layout({ images: [{ src: "/late.png", complete: false, naturalWidth: 0 }] })),
    ).toEqual([]);
  });
});

describe("coveredButtons", () => {
  it("finds a button whose center and four corners each hit another element", () => {
    const covered = { name: "Save", pinned: false, points: Array(5).fill("other") };
    expect(coveredButtons(layout({ buttons: [covered] }))).toEqual([covered]);
  });

  it("finds a pinned button under a pinned block", () => {
    const covered = { name: "Save", pinned: true, points: Array(5).fill("pinned") };
    expect(coveredButtons(layout({ buttons: [covered] }))).toEqual([covered]);
  });

  it("passes a button with one point that hits the button or nothing", () => {
    for (const open of ["button", "nothing"] as const)
      expect(
        coveredButtons(
          layout({
            buttons: [{ name: "Save", pinned: false, points: [...Array(4).fill("other"), open] }],
          }),
        ),
      ).toEqual([]);
  });

  it("passes a button of the page that scrolls under a pinned header", () => {
    expect(
      coveredButtons(
        layout({ buttons: [{ name: "Sort", pinned: false, points: Array(5).fill("pinned") }] }),
      ),
    ).toEqual([]);
  });
});
