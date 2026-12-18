import { describe, expect, it } from "bun:test";
import { average, kickoffLabel } from "./format";

describe("kickoffLabel", () => {
  it("names the day and the clock of a kickoff in the time zone of the schedule", () => {
    expect(kickoffLabel("2025-11-23T16:05:00-05:00")).toBe("Sunday 4:05 pm");
    expect(kickoffLabel("2025-10-23T20:15:00-04:00")).toBe("Thursday 8:15 pm");
    expect(kickoffLabel("2025-09-28T09:30:00-04:00")).toBe("Sunday 9:30 am");
    expect(kickoffLabel("2025-12-01T12:00:00-05:00")).toBe("Monday 12:00 pm");
  });
});

describe("average", () => {
  it("keeps up to 2 decimals and drops the trailing zeros, as the text says it", () => {
    expect([average(3.5), average(167.13), average(0), average(1622.8)]).toEqual([
      "3.5",
      "167.13",
      "0",
      "1,622.8",
    ]);
  });
});
