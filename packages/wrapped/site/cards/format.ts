export { ordinal, record, thousands } from "@cpc/design/format/format";

export function points(x: number): string {
  return x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function average(x: number): string {
  return x.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function tenths(x: number): string {
  return x.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function kickoffParts(kickoff: string): { day: string; time: string } {
  const [date, time] = kickoff.split("T");
  const [year, month, day] = date!.split("-").map(Number);
  const [hour, minute] = time!.split(":").map(Number);
  return {
    day: DAYS[new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay()]!,
    time: `${hour! % 12 || 12}:${String(minute).padStart(2, "0")} ${hour! >= 12 ? "pm" : "am"}`,
  };
}

export function kickoffLabel(kickoff: string): string {
  const [date, time] = kickoff.split("T");
  const [year, month, day] = date!.split("-").map(Number);
  const [hour, minute] = time!.split(":").map(Number);
  const weekday = DAYS[new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay()]!;
  return `${weekday} ${hour! % 12 || 12}:${String(minute).padStart(2, "0")} ${hour! >= 12 ? "pm" : "am"}`;
}

export function dollars(x: number): string {
  return `$${x.toLocaleString("en-US")}`;
}
