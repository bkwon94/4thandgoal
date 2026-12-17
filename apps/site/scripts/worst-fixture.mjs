import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fixtureRoot } from "./midseason-fixture.mjs";

const SLUG = "cpc";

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

const LONG_OWNER = "aleksandra_wisniewska_kowalczyk_2026";

const ONE_WIN_ROSTER = 12;

function jsonFiles(dir) {
  return readdirSync(dir, { recursive: true })
    .map(String)
    .filter((path) => path.endsWith(".json"))
    .map((path) => join(dir, path));
}

function walk(value, visit) {
  if (value === null || typeof value !== "object") return;
  visit(value);
  for (const child of Object.values(value)) walk(child, visit);
}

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
  return pairs.sort((a, b) => b[0].length - a[0].length);
}

function rename(pairs) {
  return (text) => {
    let out = text;
    pairs.forEach(([from], index) => {
      out = out.split(from).join(`⟦${index}⟧`);
    });
    return out.replace(/⟦(\d+)⟧/g, (_, index) => pairs[Number(index)][1]);
  };
}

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
  rmSync(root, { recursive: true, force: true });
  process.exit(run.status ?? 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
