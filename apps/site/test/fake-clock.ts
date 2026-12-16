import { afterEach, beforeEach, jest } from "bun:test";
import { stubGlobal } from "./stubs";

// WARNING: React Testing Library advances a fake clock in waitFor only when a global jest exists, so remove this stub and each wait hangs.
export function useFakeClock(): void {
  beforeEach(() => {
    jest.useFakeTimers();
    stubGlobal("jest", jest);
  });
  afterEach(() => jest.useRealTimers());
}
