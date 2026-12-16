export const CLOSED_LINE = "The trade deadline has passed. Trades open again next season.";

export function tradesClosed(lock: number | null, now: number): boolean {
  return lock !== null && now >= lock;
}
