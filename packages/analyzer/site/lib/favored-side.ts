import type { AnalyzeResponse, Lean } from "./analyze-types";

const LEANS_FOR_ASKER: Record<Lean, boolean | null> = {
  "Send it": true,
  "Lean yes": true,
  "Gut call": null,
  "Lean no": false,
  Pass: false,
};

export function favoredSide(doc: AnalyzeResponse): number | null {
  const forAsker = LEANS_FOR_ASKER[doc.lean];
  if (forAsker === null) return null;
  if (forAsker) return doc.trade.asker;
  const others = doc.trade.sides.filter((side) => side.roster_id !== doc.trade.asker);
  return others.length === 1 ? others[0].roster_id : null;
}
