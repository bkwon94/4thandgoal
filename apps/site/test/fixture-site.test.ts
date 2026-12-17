import { describe, expect, it } from "bun:test";
import { fixtureSite, readFixtureSite } from "@/fixtures/sites";

const realCwd = process.cwd();

describe("readFixtureSite", () => {
  it("points the working folder at the fixed site folder", () => {
    readFixtureSite("cpc");
    expect(process.cwd()).toBe(fixtureSite("cpc"));
  });

  it("leaves the real folder to the next test, because the preload restores the spy", () => {
    expect(process.cwd()).toBe(realCwd);
  });
});
