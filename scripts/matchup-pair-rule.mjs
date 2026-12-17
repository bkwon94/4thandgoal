import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const OWNER = "packages/league/python/src/league/parse.py";
const SOURCE_FOLDERS = [
  ["apps", "src"],
  ["packages", "python/src"],
];
const PAIRINGS = [
  /\.matchup_id\s+is\s+(?:not\s+)?None\b/,
  /\.matchup_id\s*==\s*\w+\.matchup_id\s+and\s+\w+\.roster_id\s*!=/,
];

function children(root, folder) {
  try {
    return readdirSync(join(root, folder), { withFileTypes: true });
  } catch {
    return [];
  }
}

function pythonFiles(root, folder) {
  return children(root, folder).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return pythonFiles(root, path);
    return entry.name.endsWith(".py") ? [path] : [];
  });
}

export function sourceFiles(root) {
  return SOURCE_FOLDERS.flatMap(([top, inner]) =>
    children(root, top)
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => pythonFiles(root, join(top, entry.name, inner))),
  ).sort();
}

export function check(root) {
  const files = sourceFiles(root);
  const offenses = files
    .filter((path) => path !== OWNER)
    .flatMap((path) =>
      readFileSync(join(root, path), "utf8")
        .split("\n")
        .flatMap((line, index) =>
          PAIRINGS.some((pairing) => pairing.test(line))
            ? [
                `${path}:${index + 1}: pairs rosters by the Sleeper matchup_id. A playoff week pairs by the game of the bracket. Fix: read Week.matchups, or call regular_week_opponent of ${OWNER} in a regular week only.`,
              ]
            : [],
        ),
    );
  return { files: files.length, offenses };
}

if (import.meta.main) {
  const { files, offenses } = check(process.argv[2] ?? ROOT);
  for (const offense of offenses) console.log(offense);
  const word = offenses.length === 1 ? "offense" : "offenses";
  console.log(`${offenses.length ? "fail" : "ok"}: ${files} source files, ${offenses.length} ${word}`);
  process.exitCode = offenses.length ? 1 : 0;
}
