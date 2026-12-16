export function num(x: number): string {
  return (Math.round(x * 100) / 100).toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function gap(x: number): string {
  return x >= 0 ? `+${num(x)}` : `−${num(-x)}`;
}

export function shortName(name: string): string {
  const space = name.indexOf(" ");
  if (space < 0) return name;
  return `${name[0]}. ${name.slice(space + 1)}`;
}

// WARNING: toLocaleString needs the fixed en-US locale, or the static build and the browser print different separators and hydration breaks.
export function thousands(x: number): string {
  return x.toLocaleString("en-US");
}

export function ordinal(place: number): string {
  const tens = place % 100;
  if (tens >= 11 && tens <= 13) return `${place}th`;
  const suffix = { 1: "st", 2: "nd", 3: "rd" }[place % 10] ?? "th";
  return `${place}${suffix}`;
}

export function record(wins: number, losses: number): string {
  return `${wins}-${losses}`;
}

// WARNING: JavaScript toFixed rounds by binary value, so 15.85 gives 15.8; Math.round first gives 15.9.
export function oneDecimal(x: number): string {
  return (Math.round(x * 10) / 10).toFixed(1);
}

export function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
