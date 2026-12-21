import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterAll, beforeAll, describe, expect, it, setDefaultTimeout } from "bun:test";
import { parse } from "smol-toml";
import { buildClient, REPO_ROOT } from "../client-build.mjs";
import { recipeSeason, recipeWeek, seasonRoot } from "./season-state.mjs";

setDefaultTimeout(120_000);

const SLUG = "cpc";
const REPO_CLIENT = join(REPO_ROOT, "clients", SLUG);
const SEASON_KEYS = new Set(["season", "league_season"]);

const tablesOf = (root) =>
  Object.keys(parse(readFileSync(join(root, "clients", SLUG, "client.toml"), "utf8")).seasons);
const listOf = (dir) => (existsSync(dir) ? readdirSync(dir).sort() : null);

function seasonValues(value, found = []) {
  if (Array.isArray(value)) for (const item of value) seasonValues(item, found);
  else if (value && typeof value === "object")
    for (const [key, item] of Object.entries(value)) {
      if (SEASON_KEYS.has(key) && (typeof item === "string" || typeof item === "number"))
        found.push(item);
      else seasonValues(item, found);
    }
  return found;
}

function jsonFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true })
    .map((name) => join(dir, name))
    .filter((path) => path.endsWith(".json") && statSync(path).isFile());
}

function seasonsOf(root, dirs) {
  const seasons = new Map();
  for (const dir of dirs)
    for (const file of jsonFiles(join(root, dir)))
      seasons.set(
        relative(root, file),
        new Set(seasonValues(JSON.parse(readFileSync(file, "utf8"))).map(String)),
      );
  return seasons;
}

const seasonDirs = (season) => [
  join("clients", SLUG, "published", season),
  join("clients", SLUG, "data", season),
  join("clients", SLUG, "build", season),
  join("data", "nfl", season),
];

const clientsStatus = () =>
  spawnSync("git", ["status", "--short", "--", "clients/"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))),
  }).stdout;
const STATUS_BEFORE = clientsStatus();

const roots = [];
afterAll(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function make(state) {
  const root = seasonRoot(state, SLUG);
  roots.push(root);
  return root;
}

function siteBuild(root) {
  const site = mkdtempSync(join(tmpdir(), "season-state-site-"));
  roots.push(site);
  buildClient({ slug: SLUG, root, site });
  const text = readFileSync(join(site, "src", "generated", "client-values.ts"), "utf8");
  const values = JSON.parse(text.slice(text.indexOf("= {") + 2, text.lastIndexOf("}") + 1));
  const app = join(site, "src", "app", "(client)");
  return { values, routes: readdirSync(app, { recursive: true }).map(String) };
}

describe("the state table-only", () => {
  let root;
  beforeAll(() => {
    root = make("table-only");
  });

  it("adds the table of the next season, with the provider and the league id of the season and no Lock", () => {
    expect(tablesOf(root)).toEqual(["2026", "2027"]);
    const { seasons } = parse(readFileSync(join(root, "clients", SLUG, "client.toml"), "utf8"));
    expect(seasons["2027"]).toEqual({
      provider: seasons["2026"].provider,
      league_id: seasons["2026"].league_id,
    });
  });

  it("has an empty published folder of the next season, and the weeks of the season as they are", () => {
    expect(listOf(join(root, "clients", SLUG, "published", "2027"))).toEqual([]);
    expect(listOf(join(root, "clients", SLUG, "published", "2026"))).toEqual(
      listOf(join(REPO_CLIENT, "published", "2026")),
    );
    expect(listOf(join(root, "clients", SLUG, "data", "2027"))).toBeNull();
  });

  it("keeps the current season 2026 in the site build, with its managers routes (AT-3, AT-4)", () => {
    const { values, routes } = siteBuild(root);
    expect(values.season).toBe(2026);
    expect(routes).toContain(join("[season]", "managers", "page.tsx"));
  });
});

describe("the state two-seasons", () => {
  let root;
  beforeAll(() => {
    root = make("two-seasons");
  });

  it("has the tables of both seasons", () => {
    expect(tablesOf(root)).toEqual(["2026", "2027"]);
  });

  it("makes 2027 the current season of the site build (AT-4)", () => {
    expect(siteBuild(root).values.season).toBe(2027);
  });

  it("copies weeks 06 and 07 and the season files into the next season", () => {
    expect(listOf(join(root, "clients", SLUG, "published", "2027"))).toEqual([
      "managers.json",
      "rankings.json",
      "week-06",
      "week-07",
    ]);
    expect(listOf(join(root, "clients", SLUG, "data", "2027"))).toEqual([
      "league.json",
      "week-06",
      "week-07",
    ]);
    expect(listOf(join(root, "data", "nfl", "2027"))).toEqual(
      listOf(join(REPO_ROOT, "data", "nfl", "2026")),
    );
    expect(listOf(join(root, "clients", SLUG, "published", "2026"))).toEqual(
      listOf(join(REPO_CLIENT, "published", "2026")),
    );
  });

  it("gives each season value of each copied JSON file the next season", () => {
    const seasons = seasonsOf(root, seasonDirs("2027"));
    expect(seasons.has(join("clients", SLUG, "published", "2027", "week-07", "page.json"))).toBe(
      true,
    );
    const valued = [...seasons].filter(([, values]) => values.size > 0);
    expect(valued.length).toBeGreaterThan(5);
    for (const [file, values] of valued) expect([file, [...values]]).toEqual([file, ["2027"]]);
  });

  it("keeps the season values of the season", () => {
    const page = JSON.parse(
      readFileSync(
        join(root, "clients", SLUG, "published", "2026", "week-07", "page.json"),
        "utf8",
      ),
    );
    expect(seasonValues(page)).toEqual([2026]);
  });
});

describe("the state past-season", () => {
  let root;
  beforeAll(() => {
    root = make("past-season");
  });

  it("names the table of the season by the season before it", () => {
    expect(tablesOf(root)).toEqual(["2025"]);
  });

  it("makes 2025 the current season of the site build", () => {
    expect(siteBuild(root).values.season).toBe(2025);
  });

  it("names each season folder by the season before it", () => {
    for (const [repo, temp] of [
      [join(REPO_CLIENT, "published", "2026"), join(root, "clients", SLUG, "published")],
      [join(REPO_CLIENT, "data", "2026"), join(root, "clients", SLUG, "data")],
      [join(REPO_CLIENT, "build", "2026"), join(root, "clients", SLUG, "build")],
      [join(REPO_ROOT, "data", "nfl", "2026"), join(root, "data", "nfl")],
    ]) {
      if (!existsSync(repo)) continue;
      expect(listOf(join(temp, "2026"))).toBeNull();
      expect(listOf(join(temp, "2025"))).toEqual(listOf(repo));
    }
  });

  it("gives each season value of each JSON file the season before, with its type", () => {
    const seasons = seasonsOf(root, seasonDirs("2025"));
    const valued = [...seasons].filter(([, values]) => values.size > 0);
    expect(valued.length).toBeGreaterThan(20);
    for (const [file, values] of valued) expect([file, [...values]]).toEqual([file, ["2025"]]);
    const page = JSON.parse(
      readFileSync(
        join(root, "clients", SLUG, "published", "2025", "week-13", "page.json"),
        "utf8",
      ),
    );
    expect(seasonValues(page)).toEqual([2025]);
  });
});

describe("the state playoff-15", () => {
  let root;
  beforeAll(() => {
    root = make("playoff-15");
  });

  it("holds the season 2025 of the fixture alone, as the current season", () => {
    expect(tablesOf(root)).toEqual(["2025"]);
    expect(listOf(join(root, "clients", SLUG, "published"))).toEqual(["2025"]);
    expect(recipeSeason({ client: SLUG, season: { state: "playoff-15", root } })).toBe(2025);
  });

  it("holds weeks 14 and 15 and the season files, as the weekly build and the publish leave them", () => {
    const published = join(root, "clients", SLUG, "published", "2025");
    expect(listOf(published)).toEqual(["managers.json", "rankings.json", "week-14", "week-15"]);
    expect(existsSync(join(published, "wrapped.json"))).toBe(false);
    for (const name of ["page.json", "topics.json"])
      expect(existsSync(join(published, "week-15", name))).toBe(true);
    const page = JSON.parse(readFileSync(join(published, "week-15", "page.json"), "utf8"));
    expect([page.edition, page.pick]).toEqual(["playoff", null]);
    expect(existsSync(join(root, "clients", SLUG, "data", "2025", "league.json"))).toBe(true);
  });
});

describe("the state playoff-17", () => {
  let root;
  beforeAll(() => {
    root = make("playoff-17");
  });

  it("gives each team whose manager plays in the season of the repo the avatar file of that manager", () => {
    const week = join(root, "clients", SLUG, "published", "2025", "week-17");
    const avatars = JSON.parse(readFileSync(join(week, "page.json"), "utf8")).avatars;
    const own = Object.entries(avatars).filter(([, path]) => path.startsWith("avatars/"));
    expect(own.length).toBe(10);
    for (const [rosterId, path] of own) {
      expect(path).toMatch(new RegExp(`^avatars/${rosterId}\\.(jpg|webp|png)$`));
      expect(existsSync(join(week, path))).toBe(true);
    }
    const rest = Object.values(avatars).filter((path) => !path.startsWith("avatars/"));
    expect(rest).toEqual(["../../images/avatar-default.svg", "../../images/avatar-default.svg"]);
  });

  it("holds the published decks of Wrapped of the fixture season beside week 17", () => {
    const published = join(root, "clients", SLUG, "published", "2025");
    expect(listOf(published)).toContain("week-17");
    expect(readFileSync(join(published, "wrapped.json"), "utf8")).toBe(
      readFileSync(
        join(REPO_ROOT, "packages", "wrapped", "site", "fixtures", "cpc-2025.json"),
        "utf8",
      ),
    );
  });
});

describe("a season state", () => {
  it("stops on an unknown state and names the states", () => {
    expect(() => seasonRoot("three-seasons", SLUG)).toThrow(
      'unknown season state "three-seasons". The states are table-only, two-seasons, past-season, playoff-15, playoff-16, and playoff-17.',
    );
  });

  it("changes no file under clients/", () => {
    expect(clientsStatus()).toBe(STATUS_BEFORE);
  });
});

describe("the season of a recipe", () => {
  const repoSeason = Math.max(...tablesOf(REPO_ROOT).map(Number));

  it("is the current season of the repo client with no instance", () => {
    expect(recipeSeason(null)).toBe(repoSeason);
  });

  it("is the current season of the root of the season state of the instance", () => {
    for (const [state, season] of [
      ["table-only", repoSeason],
      ["two-seasons", repoSeason + 1],
      ["past-season", repoSeason - 1],
    ])
      expect(recipeSeason({ client: SLUG, season: { state, root: make(state) } })).toBe(season);
  });
});

describe("the week of a recipe", () => {
  const repoSeason = Math.max(...tablesOf(REPO_ROOT).map(Number));
  const published = join(REPO_CLIENT, "published", String(repoSeason));
  const repoWeek = Math.max(
    ...readdirSync(published)
      .filter((name) => /^week-\d{2}$/.test(name) && existsSync(join(published, name, "page.json")))
      .map((name) => Number(name.slice("week-".length))),
  );

  it("is the newest published week of the current season of the repo client with no instance", () => {
    expect(recipeWeek(null)).toBe(repoWeek);
  });

  it("is the newest published week of the current season of the season state of the instance", () => {
    for (const [state, week] of [
      ["table-only", repoWeek],
      ["two-seasons", 7],
      ["past-season", repoWeek],
    ])
      expect(recipeWeek({ client: SLUG, season: { state, root: make(state) } })).toBe(week);
  });

  it("is null for a season with no published week", () => {
    const root = make("table-only");
    rmSync(join(root, "clients", SLUG, "published", String(repoSeason)), { recursive: true });
    expect(recipeWeek({ client: SLUG, season: { state: "table-only", root } })).toBeNull();
  });
});
