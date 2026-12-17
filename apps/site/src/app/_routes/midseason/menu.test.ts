import { afterEach, describe, expect, it } from "bun:test";
import fixture from "@cpc/midseason/fixtures/midseason.json";
import { publicOver, removePublics } from "./temp-public";

afterEach(removePublics);

async function linkOver(report?: unknown) {
  publicOver({ latest: 8, report });
  return (await import("./menu")).menuLink();
}

describe("the menu link of the midseason package", () => {
  it("links the report of the season of the latest week", async () => {
    expect(await linkOver(fixture)).toEqual({
      label: "Midseason Report",
      href: "/2026/midseason/",
    });
  });

  it("gives no link when the season has no midseason file", async () => {
    expect(await linkOver()).toBeNull();
  });
});
