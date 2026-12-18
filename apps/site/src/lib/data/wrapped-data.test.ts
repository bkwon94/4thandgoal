import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, spyOn } from "bun:test";
import wrapped from "@cpc/wrapped/fixtures/cpc-2025.json";
import week17 from "../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { loadWrapped } from "./wrapped-data";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function publicWith(files: Record<string, unknown>) {
  const root = mkdtempSync(join(tmpdir(), "wrapped-data-"));
  roots.push(root);
  for (const [path, data] of Object.entries(files)) {
    const file = join(root, "public", path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
  }
  spyOn(process, "cwd").mockReturnValue(root);
}

describe("loadWrapped", () => {
  it("gives the address of wrapped.json and the avatar of each team from the latest week", () => {
    publicWith({ "2025/wrapped.json": wrapped, "2025/week-17/page.json": week17 });
    const found = loadWrapped("2025");
    expect(found?.src).toBe("/2025/wrapped.json");
    expect(found?.avatars["8"]).toBe("/images/avatar-default.svg");
    expect(Object.keys(found?.avatars ?? {})).toHaveLength(12);
  });

  it("gives an avatar path from the week folder for a path in that folder", () => {
    const page = { ...week17, avatars: { "8": "avatars/8.jpg" } };
    publicWith({ "2025/wrapped.json": wrapped, "2025/week-17/page.json": page });
    expect(loadWrapped("2025")?.avatars["8"]).toBe("/2025/week-17/avatars/8.jpg");
  });

  it("gives nothing for a season with no wrapped.json", () => {
    publicWith({ "2025/week-17/page.json": week17 });
    expect(loadWrapped("2025")).toBeNull();
  });

  it("refuses a wrapped.json that breaks the schema", () => {
    publicWith({ "2025/wrapped.json": { season: 2025 } });
    expect(() => loadWrapped("2025")).toThrow();
  });
});
