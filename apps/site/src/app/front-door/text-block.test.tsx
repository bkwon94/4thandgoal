import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { TextBlock } from "./text-block";

type Case = {
  name: string;
  text: string;
  blocks: { tag: string; text: string }[];
  strong: string[];
  em: string[];
  li: string[];
};

const CASES: Case[] = JSON.parse(
  readFileSync(
    join(__dirname, "..", "..", "..", "..", "api", "tests", "fixtures", "text-marks.json"),
    "utf8",
  ),
);

afterEach(cleanup);

describe("the text block over the shared text marks", () => {
  it.each(CASES)("$name", ({ text, blocks, strong, em, li }) => {
    const { container } = render(<TextBlock text={text} />);
    const root = container.querySelector("[data-text-block]")!;
    const texts = (selector: string) =>
      [...root.querySelectorAll(selector)].map((node) => node.textContent);
    expect(
      [...root.children].map((node) => ({
        tag: node.tagName.toLowerCase(),
        text: node.textContent,
      })),
    ).toEqual(blocks);
    expect(texts("strong")).toEqual(strong);
    expect(texts("em")).toEqual(em);
    expect(texts("li")).toEqual(li);
    expect(root.querySelectorAll("a, img, h1, h2, h3, table, script, b, i").length).toBe(0);
  });
});
