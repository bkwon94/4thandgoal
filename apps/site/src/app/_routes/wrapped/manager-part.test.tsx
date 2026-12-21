import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import wrapped from "@cpc/wrapped/fixtures/cpc-2025.json";
import week17 from "../../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { ManagerPart } from "./manager-part";

const roots: string[] = [];
beforeEach(() => {
  window.history.replaceState(null, "", "/2025/managers/8/");
  spyOn(globalThis, "fetch").mockResolvedValue(Response.json(wrapped));
});
afterEach(() => {
  cleanup();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function publicWith(files: Record<string, unknown>) {
  const root = mkdtempSync(join(tmpdir(), "manager-part-"));
  roots.push(root);
  for (const [path, data] of Object.entries(files)) {
    const file = join(root, "public", path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, JSON.stringify(data));
  }
  spyOn(process, "cwd").mockReturnValue(root);
}

describe("the Wrapped button of a manager page", () => {
  it("opens the deck of that manager over the manager page", () => {
    publicWith({ "2025/wrapped.json": wrapped, "2025/week-17/page.json": week17 });
    render(<ManagerPart season="2025" rosterId={8} />);
    fireEvent.click(screen.getByRole("button", { name: "Your 2025 Fantasy Season Wrapped" }));
    expect(window.location.pathname).toBe("/2025/managers/8/");
    expect(window.location.search).toBe("?wrapped=8");
  });

  it("shows nothing for a season with no wrapped.json", () => {
    publicWith({ "2025/week-17/page.json": week17 });
    const { container } = render(<ManagerPart season="2025" rosterId={8} />);
    expect(container.textContent).toBe("");
  });
});
