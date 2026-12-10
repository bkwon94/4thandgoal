import { describe, it, spyOn } from "bun:test";
import { stubGlobal } from "../../../../../apps/site/test/stubs";

spyOn(console, "error").mockImplementation(() => {});

describe("a group", () => {
  stubGlobal("fetch", () => Promise.reject(new Error("down")));
  it("runs", () => {});
});
