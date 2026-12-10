import { beforeEach, it } from "bun:test";
import { stubEnv, stubGlobal } from "../../../../../apps/site/test/stubs";

beforeEach(() => {
  stubGlobal("fetch", () => Promise.reject(new Error("down")));
  stubEnv("TZ", "UTC");
});

it("reads the page URL", () => {
  window.location.hash = "#top";
});
