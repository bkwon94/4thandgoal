import { it, jest, mock, spyOn } from "bun:test";

it("restores by hand", () => {
  const spy = spyOn(console, "error").mockImplementation(() => {});
  spy.mockRestore();
  mock.restore();
  jest.restoreAllMocks();
});
