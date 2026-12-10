import { expect, test } from "bun:test";

test("fails on purpose in CI for the fast-loop evidence of AT-16", () => {
  expect(process.env.CI).toBeUndefined();
});
