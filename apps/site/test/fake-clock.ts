import { afterEach, beforeEach, jest } from "bun:test";
import { stubGlobal } from "./stubs";

/**
 * Run each test of the file on the fake clock of `bun:test`, which fakes the timers, `Date`, and `performance.now`.
 * React Testing Library advances a fake clock in `waitFor` and `findBy` only when it finds a global `jest`, so the
 * helper stubs it. A hold of the page then passes in fake time, and no test waits for it in real time.
 */
export function useFakeClock(): void {
  beforeEach(() => {
    jest.useFakeTimers();
    stubGlobal("jest", jest);
  });
  afterEach(() => jest.useRealTimers());
}
