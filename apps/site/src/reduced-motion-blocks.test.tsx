import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "bun:test";
import { stubGlobal } from "../test/stubs";
import {
  type AnswerBlock,
  BlockView,
  answerBlockOf,
  answerBlockSchema,
} from "@/app/front-door/answer-block";

beforeEach(() =>
  stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  ),
);

const FIXTURES = join(__dirname, "fixtures");
const STREAMS = join(__dirname, "app", "front-door", "fixtures");

function blocksOf(value: unknown, found: AnswerBlock[] = []): AnswerBlock[] {
  if (Array.isArray(value)) for (const each of value) blocksOf(each, found);
  else if (value && typeof value === "object") {
    const block = "kind" in value ? answerBlockOf(value) : null;
    if (block) found.push(block);
    else for (const each of Object.values(value)) blocksOf(each, found);
  }
  return found;
}

const partsOf = (path: string) =>
  readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.startsWith("data: {"))
    .map((line) => JSON.parse(line.slice("data: ".length)) as unknown);

function recordedBlocks(): Map<string, AnswerBlock> {
  const sources: unknown[] = [
    JSON.parse(
      readFileSync(
        join(FIXTURES, "recap", "cpc", "public", "2026", "week-09", "topics.json"),
        "utf8",
      ),
    ),
  ];
  for (const folder of ["personal-answer", "free-answer"]) {
    for (const name of readdirSync(join(FIXTURES, folder)).filter((file) => file.endsWith(".sse")))
      sources.push(partsOf(join(FIXTURES, folder, name)));
  }
  for (const name of readdirSync(STREAMS).filter((file) => file.endsWith(".json")))
    sources.push(JSON.parse(readFileSync(join(STREAMS, name), "utf8")));
  const byKind = new Map<string, AnswerBlock>();
  const size = (block?: AnswerBlock) => (block ? JSON.stringify(block).length : 0);
  for (const block of blocksOf(sources))
    if (size(block) > size(byKind.get(block.kind))) byKind.set(block.kind, block);
  return byKind;
}

const BLOCKS = recordedBlocks();
const KINDS = answerBlockSchema.options.map((option) => option.shape.kind.value);

function expectNoMove(root: HTMLElement) {
  for (const part of [root, ...root.querySelectorAll<HTMLElement>("*")]) {
    expect(part.style.filter).not.toMatch(/blur/);
    if (part.closest("[data-total]")) {
      if (part.style.transform) expect(part.className).toContain("motion-reduce:transition-none");
      continue;
    }
    expect(part.style.transform).not.toMatch(/translate|scale/);
  }
}

async function expectShown(root: HTMLElement) {
  root.querySelectorAll("img").forEach((img) => fireEvent.load(img));
  await waitFor(
    () => {
      for (const part of [root, ...root.querySelectorAll<HTMLElement>("*")]) {
        if (part.matches('input[type="radio"][aria-hidden="true"]')) continue;
        expect(part.style.opacity).not.toBe("0");
      }
    },
    { timeout: 3000 },
  );
}

describe("Reduced motion on the blocks of an Answer (AT-39)", () => {
  it("has recorded data for every block kind", () => {
    expect([...BLOCKS.keys()].sort()).toEqual([...KINDS].sort());
  });

  it.each(KINDS)("shows the %s block at once, with no slide and no blur", async (kind) => {
    const { container } = render(<BlockView block={BLOCKS.get(kind)!} live />);
    const block = container.querySelector<HTMLElement>("[data-block]")!;
    expect(block.getAttribute("data-block")).toBe(kind);
    expectNoMove(container);
    await expectShown(container);
    expectNoMove(container);
  });

  it("does not roll the digits of the lineup total with reduced motion, when the toggle changes the total", async () => {
    const lineup = blocksOf(partsOf(join(FIXTURES, "personal-answer", "start-sit-swap.sse"))).find(
      (block) => block.kind === "lineup",
    )!;
    const { container } = render(<BlockView block={lineup} live />);
    await expectShown(container);
    const total = container.querySelector<HTMLElement>("[data-total]")!;
    const before = total.getAttribute("data-total");
    fireEvent.click(
      Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]')).find(
        (button) => button.textContent === "By projection",
      )!,
    );
    expect(container.querySelector("[data-total]")!.getAttribute("data-total")).not.toBe(before);
    const columns = Array.from(container.querySelectorAll<HTMLElement>("[data-total] *")).filter(
      (part) => /translateY/.test(part.style.transform),
    );
    expect(columns.length).toBeGreaterThan(0);
    for (const column of columns)
      expect(column.className).toContain("motion-reduce:transition-none");
    expectNoMove(container);
  });

  it.each(["lineup", "waiver_list", "sell_list", "trade"])(
    "opens a row of the %s block at once, with no slide and no blur",
    async (kind) => {
      const { container } = render(<BlockView block={BLOCKS.get(kind)!} live />);
      await expectShown(container);
      const row = Array.from(container.querySelectorAll<HTMLElement>("button[aria-expanded]")).find(
        (button) => button.getAttribute("aria-expanded") === "false",
      )!;
      expect(row).toBeTruthy();
      fireEvent.click(row);
      expect(row.getAttribute("aria-expanded")).toBe("true");
      const detail = document.getElementById(row.getAttribute("aria-controls") ?? "")!;
      expect(detail.hasAttribute("hidden")).toBe(false);
      const card = detail.closest<HTMLElement>(".open-card");
      if (card) expect(card.style.getPropertyValue("--oc-dur")).toBe("0.45s");
      expectNoMove(container);
      await expectShown(detail);
    },
  );
});
