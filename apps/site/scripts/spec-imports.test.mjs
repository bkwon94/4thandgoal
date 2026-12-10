/**
 * Playwright loads each spec of e2e/ and each file that it imports as CommonJS. A file with `import.meta` stops the load with
 * "Cannot use 'import.meta' outside a module", and the project then finds no tests. This test follows each relative import
 * of each spec and fails on a file that uses `import.meta`.
 */
import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const E2E = join(SITE, "e2e");
const ENDINGS = ["", ".ts", ".tsx", ".mjs", "/index.ts", "/index.tsx"];
const IMPORT_META = /\bimport\.meta\b/;

function resolveImport(from, path) {
  const base = join(dirname(from), path);
  return ENDINGS.map((ending) => base + ending).find(
    (file) => existsSync(file) && !file.endsWith("/"),
  );
}

function relativeImports(file) {
  const text = readFileSync(file, "utf8");
  return [...text.matchAll(/(?:from|import)\s*\(?\s*"(\.{1,2}\/[^"]+)"/g)].map((match) => match[1]);
}

/* Each file that a spec reaches through relative imports, the spec too. */
function reachedFiles(spec) {
  const seen = new Set();
  const queue = [spec];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const path of relativeImports(file)) {
      const target = resolveImport(file, path);
      if (target && !target.endsWith(".json") && !target.endsWith(".css")) queue.push(target);
    }
  }
  return [...seen];
}

describe("the imports of the Playwright specs", () => {
  const specs = readdirSync(E2E)
    .filter((name) => name.endsWith(".spec.ts"))
    .map((name) => join(E2E, name));

  it("finds the specs", () => {
    expect(specs.length).toBeGreaterThan(0);
  });

  it("reach no file that uses import.meta", () => {
    const bad = specs.flatMap((spec) =>
      reachedFiles(spec)
        .filter((file) => IMPORT_META.test(readFileSync(file, "utf8")))
        .map((file) => `${relative(SITE, spec)} -> ${relative(SITE, file)}`),
    );
    expect(bad).toEqual([]);
  });
});
