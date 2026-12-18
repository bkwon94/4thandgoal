export { ordinal, record, thousands } from "@cpc/design/format/format";

export function points(x: number): string {
  return x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function tenths(x: number): string {
  return x.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function dollars(x: number): string {
  return `$${x.toLocaleString("en-US")}`;
}
