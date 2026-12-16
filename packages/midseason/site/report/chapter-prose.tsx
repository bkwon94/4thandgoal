import { Blurb as BlurbText } from "@cpc/design/parts/blurb";
import type { Blurb } from "../schema/midseason-types";

export const blurbText = (blurb: Blurb) =>
  blurb.sentences.map((sentence) => sentence.text).join(" ");

export function ChapterProse({ blurb, dark }: { blurb: Blurb | null; dark?: boolean }) {
  if (blurb === null) return null;
  return <BlurbText dark={dark}>{blurbText(blurb)}</BlurbText>;
}
