import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spyOn } from "bun:test";
import { weekPageJson } from "@/fixtures/week-page-json";

const roots: string[] = [];

export function publicOver({
  latest = 8,
  report,
  sim,
  avatars = {},
}: {
  latest?: number;
  report?: unknown;
  sim?: unknown;
  avatars?: Record<string, string>;
}): void {
  const root = mkdtempSync(join(tmpdir(), "midseason-public-"));
  roots.push(root);
  for (let week = 6; week <= latest; week++) {
    const folder = join(root, "public", "2026", `week-${String(week).padStart(2, "0")}`);
    mkdirSync(folder, { recursive: true });
    writeFileSync(
      join(folder, "page.json"),
      weekPageJson({ week, avatars: week === latest ? avatars : {} }),
    );
  }
  if (report !== undefined)
    writeFileSync(join(root, "public", "2026", "midseason.json"), JSON.stringify(report));
  if (sim !== undefined)
    writeFileSync(join(root, "public", "2026", "sim.json"), JSON.stringify(sim));
  spyOn(process, "cwd").mockReturnValue(root);
}

export function removePublics(): void {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
}
