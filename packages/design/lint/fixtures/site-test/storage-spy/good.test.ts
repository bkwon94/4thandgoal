import { beforeEach, spyOn } from "bun:test";

beforeEach(() => {
  spyOn(Storage.prototype, "getItem").mockImplementation(() => "fake");
});
