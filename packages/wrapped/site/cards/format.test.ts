import { describe, expect, it } from "bun:test";
import { kickoffLabel } from "./format";

describe("kickoffLabel", () => {
  it("names the day and the clock of a kickoff in the time zone of the schedule", () => {
    expect(kickoffLabel("2025-11-23T16:05:00-05:00")).toBe("Sunday 4:05 pm");
    expect(kickoffLabel("2025-10-23T20:15:00-04:00")).toBe("Thursday 8:15 pm");
    expect(kickoffLabel("2025-09-28T09:30:00-04:00")).toBe("Sunday 9:30 am");
    expect(kickoffLabel("2025-12-01T12:00:00-05:00")).toBe("Monday 12:00 pm");
  });
});
