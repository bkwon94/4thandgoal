import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const STATIC_FOLDERS = new Set(["chunks", "media"]);

function buildIdOf(root) {
  return readdirSync(join(root, "_next", "static")).find((name) => !STATIC_FOLDERS.has(name));
}

function filesOf(root) {
  const id = buildIdOf(root);
  const files = new Map();
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const name = relative(root, path).replaceAll(id, "BUILD_ID");
    files.set(name, readFileSync(path, "latin1").replaceAll(id, "BUILD_ID"));
  }
  return files;
}

export function exportDiff(first, second) {
  const [a, b] = [filesOf(first), filesOf(second)];
  const names = new Set([...a.keys(), ...b.keys()]);
  return [...names].filter((name) => a.get(name) !== b.get(name)).sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [first, second] = process.argv.slice(2);
  const diff = exportDiff(first, second);
  for (const name of diff) console.log(`differs: ${name}`);
  console.log(
    diff.length === 0 ? "The two exports hold the same files." : `${diff.length} files differ.`,
  );
  process.exit(diff.length === 0 ? 0 : 1);
}
