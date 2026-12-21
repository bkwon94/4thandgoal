import { describe, expect, it } from "bun:test";
import { initialsOf } from "./initials";

describe("initialsOf", () => {
  it("gives the first letter of the first two words", () => {
    expect(initialsOf("Tet2 Holiday")).toBe("TH");
    expect(initialsOf("Mr. Steinfeld & Sons")).toBe("MS");
    expect(initialsOf("Pukachu")).toBe("P");
  });

  it("gives the first sign of a name with no letter, so no picture is blank", () => {
    expect(initialsOf("💿 🐑")).toBe("💿");
  });
});
