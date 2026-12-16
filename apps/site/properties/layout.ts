export type Box = { top: number; bottom: number; left: number; right: number };

export type TextLine = Box & { owner: number };

export type ImageView = { src: string; complete: boolean; naturalWidth: number };

export type PointHit = "button" | "nothing" | "pinned" | "other";

export type ButtonView = { name: string; pinned: boolean; points: PointHit[] };

export type PageLayout = {
  lines: TextLine[];
  scrollWidth: number;
  clientWidth: number;
  images: ImageView[];
  buttons: ButtonView[];
};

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
