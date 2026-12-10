/**
 * Tests of the check that two static exports hold the same files.
 * Each Next build gets its own random build ID, so the check reads each export with its build ID taken out.
 */
import { afterEach, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { exportDiff } from "./same-export.mjs";

const roots = [];

function exportOf(buildId, files) {
  const root = mkdtempSync(join(tmpdir(), "same-export-"));
  roots.push(root);
  mkdirSync(join(root, "_next", "static", "chunks"), { recursive: true });
  mkdirSync(join(root, "_next", "static", buildId));
  writeFileSync(join(root, "_next", "static", buildId, "_buildManifest.js"), buildId);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text.replaceAll("ID", buildId));
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("the diff of two exports", () => {
  it("is empty when the exports differ only in the build ID", () => {
    const files = { "index.html": '<p>"b":"ID"</p>', "2026/week-08/index.txt": "week ID" };
    expect(exportDiff(exportOf("aaaa1111", files), exportOf("bbbb2222", files))).toEqual([]);
  });

  it("names a file whose text differs", () => {
    const first = exportOf("aaaa1111", { "index.html": "one ID" });
    const second = exportOf("bbbb2222", { "index.html": "two ID" });
    expect(exportDiff(first, second)).toEqual(["index.html"]);
  });

  it("names a file that only one export holds", () => {
    const first = exportOf("aaaa1111", { "index.html": "x", "analyze/index.html": "y" });
    const second = exportOf("bbbb2222", { "index.html": "x" });
    expect(exportDiff(first, second)).toEqual(["analyze/index.html"]);
  });
});
