import { oneDecimal, record } from "@cpc/design/format/format";

export const fullRecord = (wins: number, losses: number, ties: number) =>
  ties > 0 ? `${record(wins, losses)}-${ties}` : record(wins, losses);

export const signedOne = (x: number) => (x >= 0 ? `+${oneDecimal(x)}` : `−${oneDecimal(-x)}`);

export const signedTwo = (x: number) => (x >= 0 ? `+${teamScore(x)}` : `−${teamScore(-x)}`);

// WARNING: JavaScript toFixed rounds by the binary value, so Math.round must come first for a correct second decimal.
export const teamScore = (x: number) => (Math.round(x * 100) / 100).toFixed(2);
