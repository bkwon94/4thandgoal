/** A box on the page, in CSS px from the top left of the viewport. */
export type Box = { top: number; bottom: number; left: number; right: number };

/** One line of a visible text, with the index of the element that holds the text. */
export type TextLine = Box & { owner: number };

/** One visible image with a box. */
export type ImageView = { src: string; complete: boolean; naturalWidth: number };

/** What `elementFromPoint` hits at one point of a button: the button, nothing, a pinned element, or another element. */
export type PointHit = "button" | "nothing" | "pinned" | "other";

/** One visible, enabled button in the viewport, and the hit at its center and at each of its four inset corners. */
export type ButtonView = { name: string; pinned: boolean; points: PointHit[] };

/** The layout of one page, as the extractor of properties/spec.ts reads it. */
export type PageLayout = {
  lines: TextLine[];
  scrollWidth: number;
  clientWidth: number;
  images: ImageView[];
  buttons: ButtonView[];
};

/** Two text lines overlap when they share more than this many px on each axis. Less is the touch of two near lines. */
export const OVERLAP_PX = 2;

const SUBPIXEL_PX = 1;

export function overlappingLines(lines: readonly TextLine[]): [TextLine, TextLine] | null {
  const boxes = lines
    .filter((line) => line.bottom - line.top > OVERLAP_PX && line.right - line.left > OVERLAP_PX)
    .sort((a, b) => a.top - b.top);
  for (const [index, a] of boxes.entries()) {
    for (const b of boxes.slice(index + 1)) {
      if (b.top >= a.bottom - OVERLAP_PX) break;
      if (a.owner === b.owner) continue;
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const down = Math.min(a.bottom, b.bottom) - b.top;
      if (across > OVERLAP_PX && down > OVERLAP_PX) return [a, b];
    }
  }
  return null;
}

export const scrollsSideways = (page: PageLayout): boolean =>
  page.scrollWidth > page.clientWidth + SUBPIXEL_PX;

export const brokenImages = (page: PageLayout): ImageView[] =>
  page.images.filter((image) => image.complete && image.naturalWidth === 0);

const isOpen = (hit: PointHit) => hit === "button" || hit === "nothing";

export const coveredButtons = (page: PageLayout): ButtonView[] =>
  page.buttons.filter(
    (button) =>
      !button.points.some(isOpen) &&
      (button.pinned || !button.points.every((hit) => hit === "pinned")),
  );
