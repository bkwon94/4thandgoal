/**
 * Writes the worst-case fixture of the site into public/: a temp copy of the cpc client whose published JSON carries
 * long team names, long player names, missing avatars and headshots, a 1-win record, and a negative score.
 */
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fixtureRoot } from "./midseason-fixture.mjs";

/* The client that the fixture copies. Run it with a dev server up: "node scripts/worst-fixture.mjs" swaps the data under
   public/, and "CLIENT=cpc node scripts/client-build.mjs" puts the real data back. A build runs the client build first,
   so the fixture never ships. */
const SLUG = "cpc";

/* Realistic team names by roster id: long puns, emoji, one letter, diacritics, and an apostrophe. No schema limits the
   name, and Sleeper allows long names, so each one is a name a manager could type. */
const TEAM_NAMES = {
  1: "Amon-Ra St. Brown Chicken Biscuit Club 🐻🍗",
  2: "J",
  3: "Saquon Deez Nuts — The Revenge Tour 2026",
  4: "🏈🏈🏈",
  5: "Christian McCaffrey's Calf Strain Support Group",
  6: "Ja'Marr Chase the Bag Industries International",
  7: "Bijan Mustard",
  8: "Hollywood Brown's Hollywood Ending (Director's Cut)",
  9: "Jaxon Smith-Njigba Smith-Njigba Smith-Njigba",
  10: "Đặng Thị Ngọc Hân's Fantasy Team",
  11: "Kowalczyk-Wiśniewska Gridiron Collective",
  12: "Ty",
};

/* Long NFL player names, given to the players that the pages show most. */
const PLAYER_NAMES = [
  "Amon-Ra St. Brown",
  "Jaxon Smith-Njigba",
  "Marquise 'Hollywood' Brown",
  "Clyde Edwards-Helaire",
  "Equanimeous St. Brown",
  "Kenneth Walker III",
  "Ja'Marr Chase",
  "Christian McCaffrey",
  "Michael Pittman Jr.",
  "Jacory Croskey-Merritt",
];

/* The Sleeper user name of roster 1: long, with underscores and no space to wrap at. */
const LONG_OWNER = "aleksandra_wisniewska_kowalczyk_2026";

/* The roster that holds a record of exactly 1 win, so each count reads in the singular. */
const ONE_WIN_ROSTER = 12;

/* Each JSON file under `dir`. */
function jsonFiles(dir) {
  return readdirSync(dir, { recursive: true })
    .map(String)
    .filter((path) => path.endsWith(".json"))
    .map((path) => join(dir, path));
}

/* Calls `visit` on each object and array in `value`. */
function walk(value, visit) {
  if (value === null || typeof value !== "object") return;
  visit(value);
  for (const child of Object.values(value)) walk(child, visit);
}

/* Each string in `value`, run through `change`. */
function mapStrings(value, change) {
  if (typeof value === "string") return change(value);
  if (Array.isArray(value)) return value.map((child) => mapStrings(child, change));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, mapStrings(child, change)]),
    );
  }
  return value;
}

/* The old name to new name pairs: each team name that any file gives a roster, and the most shown players. */
function renames(docs) {
  const teams = new Map();
  const players = new Map();
  for (const doc of docs) {
    walk(doc, (node) => {
      if (
        typeof node.roster_id === "number" &&
        typeof node.name === "string" &&
        node.player_id === undefined &&
        TEAM_NAMES[node.roster_id]
      ) {
        teams.set(node.name, TEAM_NAMES[node.roster_id]);
      }
      const player = typeof node.player === "string" ? node.player : node.name;
      if (typeof node.player_id === "string" && typeof player === "string") {
        const entry = players.get(node.player_id) ?? { name: player, count: 0 };
        entry.count += 1;
        players.set(node.player_id, entry);
      }
    });
  }
  const top = [...players.values()].sort((a, b) => b.count - a.count).slice(0, PLAYER_NAMES.length);
  const pairs = [...teams.entries()];
  top.forEach((entry, index) => pairs.push([entry.name, PLAYER_NAMES[index]]));
  // The longest old name goes first, so a name inside another name never takes part of it.
  return pairs.sort((a, b) => b[0].length - a[0].length);
}

/* The string with each old name swapped for its new name. A token stands in first, so a new name that holds an old
   name is not swapped again. */
function rename(pairs) {
  return (text) => {
    let out = text;
    pairs.forEach(([from], index) => {
      out = out.split(from).join(`⟦${index}⟧`);
    });
    return out.replace(/⟦(\d+)⟧/g, (_, index) => pairs[Number(index)][1]);
  };
}

/* The worst-case changes that are not names: missing avatars and headshots, a long owner, one win, a negative score. */
function worsen(doc) {
  walk(doc, (node) => {
    if (node.avatars && typeof node.avatars === "object" && !Array.isArray(node.avatars)) {
      for (const id of ["2", "7", "11"]) delete node.avatars[id];
    }
    if (node.headshots && typeof node.headshots === "object" && !Array.isArray(node.headshots)) {
      Object.keys(node.headshots).forEach((id, index) => {
        if (index % 2 === 0) delete node.headshots[id];
      });
    }
    if (node.roster_id === 1 && typeof node.owner === "string") node.owner = LONG_OWNER;
    if (
      node.roster_id === ONE_WIN_ROSTER &&
      typeof node.wins === "number" &&
      typeof node.losses === "number"
    ) {
      node.losses = node.wins + node.losses - 1;
      node.wins = 1;
    }
    if (node.title === "Underperformer" && typeof node.points === "number") node.points = -3.2;
  });
  return doc;
}

/* A temp root whose cpc client holds the worst-case published JSON. */
export function worstRoot() {
  const root = fixtureRoot(SLUG);
  const published = join(root, "clients", SLUG, "published");
  const files = jsonFiles(published);
  const docs = files.map((file) => JSON.parse(readFileSync(file, "utf8")));
  const change = rename(renames(docs));
  files.forEach((file, index) => {
    const doc = worsen(mapStrings(docs[index], change));
    writeFileSync(
      file,
      `${JSON.stringify(doc, null, 2)}
`,
    );
  });
  return root;
}

function main() {
  const root = worstRoot();
  const run = spawnSync("node", ["scripts/client-build.mjs"], {
    stdio: "inherit",
    env: { ...process.env, CLIENT: SLUG, CLIENT_ROOT: root },
  });
  // process.exit skips a finally block, so the temp root goes first and the exit comes after.
  rmSync(root, { recursive: true, force: true });
  process.exit(run.status ?? 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
