import type { AnalyzeResponse, FindResponse, FinderTrade } from "./analyze-types";

export function finderRead(trade: FinderTrade, doc: FindResponse): AnalyzeResponse | null {
  if (trade.lean === null || trade.case === null) return null;
  const asker = doc.trade_pair.asker.roster_id;
  return {
    trade: { asker, sides: trade.sides },
    lean: trade.lean,
    case: trade.case,
    sides: trade.sides.map((side) => ({
      roster_id: side.roster_id,
      bullets: side.roster_id === asker ? trade.bullets : [],
      week_lines: [],
    })),
    as_of: doc.as_of,
    missing: doc.missing,
    stale: doc.stale,
  };
}
