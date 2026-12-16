/**
 * The season states of the CLI verify. Each state is a temp root with a copy of one client, its schemas, and data/nfl, in
 * which the client has a second season or a past season. The site build reads the root through CLIENT_ROOT, and the
 * local API through CORNERSTONE_REPO, so no file under clients/ changes.
 *
 * The season of a state is the newest season table of the client.toml of the repo. The states:
 * - table-only: a table of the next season, a copy of the table of the season, and an empty published folder of it.
 * - two-seasons: that table, with weeks 06 and 07 and the season files of the season copied as the next season.
 * - past-season: each season folder, the season table, and each season value named as the season before.
 * - playoff-15, playoff-16, and playoff-17: cpc with the season 2025 alone, built by the pipeline from the fixture
 *   playoffs-2025 from week 14 to that week and published, as the weekly build and the publish leave it.
 */
import { spawnSync } from "node:child_process";
import {
  constants,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { parse, stringify } from "smol-toml";
import { currentSeason, REPO_ROOT } from "../client-build.mjs";
import { tempClientRoot } from "../midseason-fixture.mjs";
import { SEASON_STATES } from "./commands.mjs";
import { CliError, nearest } from "./output.mjs";

const COPIED_WEEKS = ["week-06", "week-07"];
const COPIED_SEASON_FILES = {
  published: ["managers.json", "rankings.json"],
  data: ["league.json"],
};

/* A season key of a JSON file with its value, a number or a quoted text: "season": 2026 or "league_season": "2026". */
const SEASON_VALUE = /("(?:league_)?season"\s*:\s*)("?)(\d{4})\2(?=\s*[,}\]])/g;

function rewriteSeason(dir, from, to) {
  for (const name of readdirSync(dir, { recursive: true })) {
    if (!name.endsWith(".json")) continue;
    const file = join(dir, name);
    const text = readFileSync(file, "utf8");
    const next = text.replace(SEASON_VALUE, (match, key, quote, year) =>
      year === from ? `${key}${quote}${to}${quote}` : match,
    );
    if (next !== text) writeFileSync(file, next);
  }
}

const copy = (from, to) => cpSync(from, to, { recursive: true, mode: constants.COPYFILE_FICLONE });

/* The folders that hold one folder per season: published/, data/, and build/ of the client, and data/nfl/ of the root. */
const seasonParents = (root, slug) => [
  join(root, "clients", slug, "published"),
  join(root, "clients", slug, "data"),
  join(root, "clients", slug, "build"),
  join(root, "data", "nfl"),
];

/* A new season table holds only the provider and the league id. The Lock and the Deadline week belong to one season. */
function addNextTable(values, season, next) {
  const { provider, league_id } = values.seasons[season];
  values.seasons = { ...values.seasons, [next]: { provider, league_id } };
}

function copyNextSeason(root, slug, season, next) {
  for (const base of ["published", "data"]) {
    const from = join(root, "clients", slug, base, season);
    const to = join(root, "clients", slug, base, next);
    mkdirSync(to, { recursive: true });
    for (const name of [...COPIED_WEEKS, ...COPIED_SEASON_FILES[base]])
      if (existsSync(join(from, name))) copy(join(from, name), join(to, name));
    rewriteSeason(to, season, next);
  }
  const nfl = join(root, "data", "nfl");
  if (existsSync(join(nfl, season))) {
    copy(join(nfl, season), join(nfl, next));
    rewriteSeason(join(nfl, next), season, next);
  }
}

function renamePastSeason(values, root, slug, season, past) {
  const { [season]: table, ...rest } = values.seasons;
  values.seasons = { ...rest, [past]: table };
  for (const parent of seasonParents(root, slug)) {
    if (!existsSync(join(parent, season))) continue;
    renameSync(join(parent, season), join(parent, past));
    rewriteSeason(join(parent, past), season, past);
  }
}

const PLAYOFF_STATE = /^playoff-(\d+)$/;
const PLAYOFF_FIXTURE = join(REPO_ROOT, "apps", "pipeline", "tests", "fixtures", "playoffs-2025");
const PLAYOFF_BUILD = join(REPO_ROOT, "apps", "pipeline", "tests", "playoffs.py");
// "uv run --exact" removes the packages of other members, so a run in the shared .venv breaks a check that runs beside it.
const PLAYOFF_ENV = join(REPO_ROOT, ".venv-season-state");

/* The season of the fixture alone: each season folder of the client goes, and the table names the fixture league. Then
   the pipeline builds weeks 14 to `week` with no Claude call and no network call, and publishes them. */
function playoffSeason(values, root, slug, week) {
  if (slug !== "cpc")
    throw new CliError(2, `the playoff states hold the fixture of cpc, not ${slug}`, {
      next: `bin/verify launch --client cpc --season-state playoff-${week}`,
    });
  const league = JSON.parse(readFileSync(join(PLAYOFF_FIXTURE, "league.json"), "utf8"));
  for (const season of Object.keys(values.seasons))
    for (const parent of seasonParents(root, slug).slice(0, 3))
      rmSync(join(parent, season), { recursive: true, force: true });
  values.seasons = { [league.season]: { provider: "sleeper", league_id: league.league_id } };
  writeFileSync(join(root, "clients", slug, "client.toml"), stringify(values));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.startsWith("GIT_") && key !== "ANTHROPIC_API_KEY",
    ),
  );
  const run = spawnSync(
    "uv",
    ["run", "--exact", "--package", "cornerstone", "python", PLAYOFF_BUILD, root, String(week)],
    { cwd: REPO_ROOT, encoding: "utf8", env: { ...env, UV_PROJECT_ENVIRONMENT: PLAYOFF_ENV } },
  );
  if (run.status !== 0)
    throw new CliError(
      1,
      `the pipeline build of the state playoff-${week} failed: ${run.error?.message ?? run.stderr.trim().split("\n").at(-1)}`,
    );
}

/* Makes the temp root of the state for the client `slug`, and gives its path. The caller removes it. */
export function seasonRoot(state, slug = "cpc") {
  if (!SEASON_STATES.includes(state))
    throw new CliError(
      2,
      `unknown season state "${state}". The states are ${SEASON_STATES.slice(0, -1).join(", ")}, and ${SEASON_STATES.at(-1)}.`,
      { next: `bin/verify season-root --state ${nearest(state, SEASON_STATES)}` },
    );
  if (!existsSync(join(REPO_ROOT, "clients", slug, "client.toml")))
    throw new CliError(2, `unknown client "${slug}"`, {
      next: "bin/verify season-root --state table-only --client cpc",
    });
  const root = tempClientRoot(slug, `season-${state}-`);
  if (existsSync(join(REPO_ROOT, "data", "nfl")))
    copy(join(REPO_ROOT, "data", "nfl"), join(root, "data", "nfl"));
  const toml = join(root, "clients", slug, "client.toml");
  const values = parse(readFileSync(toml, "utf8"));
  const season = String(Math.max(...Object.keys(values.seasons).map(Number)));
  const next = String(Number(season) + 1);
  if (state === "table-only") {
    addNextTable(values, season, next);
    mkdirSync(join(root, "clients", slug, "published", next), { recursive: true });
  } else if (state === "two-seasons") {
    addNextTable(values, season, next);
    copyNextSeason(root, slug, season, next);
  } else if (PLAYOFF_STATE.test(state)) {
    playoffSeason(values, root, slug, Number(PLAYOFF_STATE.exec(state)[1]));
  } else {
    renamePastSeason(values, root, slug, season, String(Number(season) - 1));
  }
  writeFileSync(toml, stringify(values));
  return root;
}

/* The season that the placeholder <season> of a recipe names: the current season of the client of the instance, in the
   root of its season state, or of cpc of the repo with no instance (ADR 0045). */
export function recipeSeason(instance) {
  const root = instance?.season?.root ?? REPO_ROOT;
  const slug = instance?.client ?? "cpc";
  const values = parse(readFileSync(join(root, "clients", slug, "client.toml"), "utf8"));
  return currentSeason(
    join(root, "clients", slug, "published"),
    Object.keys(values.seasons).map(Number),
  );
}

/* The command season-root: it makes the temp root of one state and prints its path. */
export async function seasonRootCommand({ flags }, { write }) {
  const client = flags.client ?? "cpc";
  const root = seasonRoot(flags.state, client);
  write(root);
  write(`ok: the season state ${flags.state} of ${client} is at ${root}`);
  return 0;
}
