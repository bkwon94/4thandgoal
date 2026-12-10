import { it, jest } from "bun:test";

it("fakes the timers of a plain part", () => {
  jest.useFakeTimers();
  return <div />;
});
