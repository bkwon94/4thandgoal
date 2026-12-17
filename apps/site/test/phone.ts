import { spyOn } from "bun:test";

const noMatch = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }) as unknown as MediaQueryList;

export function stubPhone(): void {
  spyOn(window, "matchMedia").mockImplementation(noMatch);
}
