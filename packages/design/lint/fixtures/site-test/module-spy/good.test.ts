import { beforeEach, describe, it, spyOn } from "bun:test";
import { stubGlobal } from "../../../../../apps/site/test/stubs";

beforeEach(() => {
  spyOn(console, "error").mockImplementation(() => {});
});

describe("a group", () => {
  beforeEach(() => {
    stubGlobal("fetch", () => Promise.reject(new Error("down")));
  });
  it("runs", () => {
    spyOn(console, "warn").mockImplementation(() => {});
  });
});
