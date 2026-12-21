import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import wrapped from "@cpc/wrapped/fixtures/cpc-2025.json";
import week17 from "../../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { clientValues } from "@/generated/client-values";
import { ManagerPart } from "./manager-part";

const CURRENT = String(clientValues.season);
const PAST = String(clientValues.season - 1);

const roots: string[] = [];
beforeEach(() => {
  window.history.replaceState(null, "", "/managers/8/");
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
    publicWith({ [`${CURRENT}/wrapped.json`]: wrapped, [`${CURRENT}/week-17/page.json`]: week17 });
    render(<ManagerPart season={CURRENT} rosterId={8} />);
    fireEvent.click(screen.getByRole("button", { name: `Your ${CURRENT} Fantasy Season Wrapped` }));
    expect(window.location.pathname).toBe("/managers/8/");
    expect(window.location.search).toBe("?wrapped=8");
  });

  it("shows nothing for a season with no wrapped.json", () => {
    publicWith({ [`${CURRENT}/week-17/page.json`]: week17 });
    const { container } = render(<ManagerPart season={CURRENT} rosterId={8} />);
    expect(container.textContent).toBe("");
  });

  it("shows nothing on a manager page of a past season, even with its wrapped.json", () => {
    publicWith({ [`${PAST}/wrapped.json`]: wrapped, [`${PAST}/week-17/page.json`]: week17 });
    const { container } = render(<ManagerPart season={PAST} rosterId={8} />);
    expect(container.textContent).toBe("");
  });
});
