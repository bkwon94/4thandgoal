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
import { extname, join } from "node:path";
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

const seasonParents = (root, slug) => [
  join(root, "clients", slug, "published"),
  join(root, "clients", slug, "data"),
  join(root, "clients", slug, "build"),
  join(root, "data", "nfl"),
];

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
// WARNING: uv run --exact removes the packages of other workspace members, so a run in the shared .venv breaks a check beside it.
const PLAYOFF_ENV = join(REPO_ROOT, ".venv-season-state");
const FINAL_WEEK = 17;
const WRAPPED_FIXTURE = join(REPO_ROOT, "packages", "wrapped", "site", "fixtures", "cpc-2025.json");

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
  if (week === FINAL_WEEK) {
    borrowAvatars(root, slug, String(league.season));
    copy(
      WRAPPED_FIXTURE,
      join(root, "clients", slug, "published", String(league.season), "wrapped.json"),
    );
  }
}

function newestWeek(dir) {
  const weeks = existsSync(dir) ? readdirSync(dir).filter((name) => WEEK_FOLDER.test(name)) : [];
  return weeks.sort().at(-1) ?? null;
}

function ownersOf(rostersFile) {
  const rosters = JSON.parse(readFileSync(rostersFile, "utf8"));
  return new Map(rosters.map((roster) => [String(roster.roster_id), roster.owner_id]));
}

function repoAvatars(slug) {
  const published = join(REPO_ROOT, "clients", slug, "published");
  const season = readdirSync(published)
    .filter((name) => /^\d{4}$/.test(name))
    .sort()
    .at(-1);
  const week = newestWeek(join(published, season));
  const folder = join(published, season, week);
  const avatars = JSON.parse(readFileSync(join(folder, "page.json"), "utf8")).avatars;
  const owners = ownersOf(
    join(REPO_ROOT, "clients", slug, "data", season, week, "raw", "rosters.json"),
  );
  return new Map(
    Object.entries(avatars)
      .filter(([, path]) => path.startsWith("avatars/"))
      .map(([rosterId, path]) => [owners.get(rosterId), join(folder, path)]),
  );
}

function borrowAvatars(root, slug, season) {
  const files = repoAvatars(slug);
  const owners = ownersOf(join(PLAYOFF_FIXTURE, `week-${FINAL_WEEK}`, "raw", "rosters.json"));
  const published = join(root, "clients", slug, "published", season);
  for (const week of readdirSync(published).filter((name) => WEEK_FOLDER.test(name))) {
    const page = join(published, week, "page.json");
    if (!existsSync(page)) continue;
    const data = JSON.parse(readFileSync(page, "utf8"));
    for (const rosterId of Object.keys(data.avatars)) {
      const from = files.get(owners.get(rosterId));
      if (!from) continue;
      const path = `avatars/${rosterId}${extname(from)}`;
      mkdirSync(join(published, week, "avatars"), { recursive: true });
      copy(from, join(published, week, path));
      data.avatars[rosterId] = path;
    }
    writeFileSync(page, JSON.stringify(data));
  }
}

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

export function recipeSeason(instance) {
  const root = instance?.season?.root ?? REPO_ROOT;
  const slug = instance?.client ?? "cpc";
  const values = parse(readFileSync(join(root, "clients", slug, "client.toml"), "utf8"));
  return currentSeason(
    join(root, "clients", slug, "published"),
    Object.keys(values.seasons).map(Number),
  );
}

const WEEK_FOLDER = /^week-(\d{2})$/;

export function recipeWeek(instance) {
  const root = instance?.season?.root ?? REPO_ROOT;
  const slug = instance?.client ?? "cpc";
  const season = join(root, "clients", slug, "published", String(recipeSeason(instance)));
  if (!existsSync(season)) return null;
  const weeks = readdirSync(season)
    .filter((name) => WEEK_FOLDER.test(name) && existsSync(join(season, name, "page.json")))
    .map((name) => Number(WEEK_FOLDER.exec(name)[1]));
  return weeks.length > 0 ? Math.max(...weeks) : null;
}

export async function seasonRootCommand({ flags }, { write }) {
  const client = flags.client ?? "cpc";
  const root = seasonRoot(flags.state, client);
  write(root);
  write(`ok: the season state ${flags.state} of ${client} is at ${root}`);
  return 0;
}
