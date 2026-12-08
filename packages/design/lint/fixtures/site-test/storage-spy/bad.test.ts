import { beforeEach, spyOn } from "bun:test";

beforeEach(() => {
  spyOn(localStorage, "getItem").mockImplementation(() => "fake");
  spyOn(window.sessionStorage, "setItem").mockImplementation(() => {});
});
