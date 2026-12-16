export const STABLE_ID = "data-stable-id";

export const TRADE_KEY = "data-trade-key";

export function stableKey(...parts: (string | number)[]): string {
  return parts
    .map((part) =>
      String(part)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    )
    .filter((part) => part !== "")
    .join("-");
}

export function stableId(...parts: (string | number)[]): { [STABLE_ID]: string } {
  return { [STABLE_ID]: stableKey(...parts) };
}

export function textId(prefix: string, text: string): { [STABLE_ID]: string } {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return stableId(prefix, hash.toString(36));
}
