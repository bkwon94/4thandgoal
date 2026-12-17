import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const FOLDERS = ["scripts", "bin"];

function scripts(root, folder) {
  let entries;
  try {
    entries = readdirSync(join(root, folder), { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".mjs") && !entry.name.endsWith(".test.mjs"))
    .map((entry) => join(folder, entry.name));
}

export function check(root) {
  const found = FOLDERS.flatMap((folder) => scripts(root, folder));
  const offenses = found
    .map((path) => ({ path, test: path.replace(/\.mjs$/, ".test.mjs") }))
    .filter(({ test }) => !existsSync(join(root, test)))
    .map(
      ({ path, test }) =>
        `${path}: a root script with no test beside it. Fix: write ${test} with bun:test.`,
    )
    .sort();
  return { scripts: found.length, offenses };
}

if (import.meta.main) {
  const { scripts: count, offenses } = check(ROOT);
  for (const offense of offenses) console.log(offense);
  const word = offenses.length === 1 ? "offense" : "offenses";
  console.log(`${offenses.length ? "fail" : "ok"}: ${count} scripts, ${offenses.length} ${word}`);
  process.exitCode = offenses.length ? 1 : 0;
}
