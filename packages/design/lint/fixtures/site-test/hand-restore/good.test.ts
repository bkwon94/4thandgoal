import { it, spyOn } from "bun:test";

it("leaves the restore to the preload", () => {
  const spy = spyOn(console, "error").mockImplementation(() => {});
  spy.mockClear();
});
