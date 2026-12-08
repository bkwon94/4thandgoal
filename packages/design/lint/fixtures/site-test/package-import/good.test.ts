import { beforeEach, it, spyOn } from "bun:test";
import { cn } from "@cpc/design/lib/cn";

beforeEach(() => {
  spyOn(globalThis, "fetch").mockImplementation(() => Promise.reject(new Error(cn("down"))));
});

it("runs", () => {});
