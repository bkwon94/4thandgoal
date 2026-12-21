import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "bun:test";
import {
  buildClient,
  buildNow,
  ClientBuildError,
  clientRoot,
  REPO_ROOT,
  SCHEMA_FILE,
  valuesSchemaFile,
} from "./client-build.mjs";

const SCRIPT = join(process.cwd(), "scripts", "client-build.mjs");
const CPC_TOML = readFileSync(join(REPO_ROOT, "clients", "cpc", "client.toml"), "utf8")
  .replace("front_door = true", "front_door = false")
  .replace("page = false", "page = true");
const CPC_BRAND = readFileSync(join(REPO_ROOT, "clients", "cpc", "brand.toml"), "utf8");
const CPC_COPY = readFileSync(join(REPO_ROOT, "clients", "cpc", "copy.toml"), "utf8");

const temps = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const VALUES_PACKAGES = readdirSync(join(REPO_ROOT, "packages")).filter((name) =>
  existsSync(join(REPO_ROOT, valuesSchemaFile(name))),
);

function tempRepo(toml = CPC_TOML, slug = "cpc", { brand = CPC_BRAND, copy = CPC_COPY } = {}) {
  const root = mkdtempSync(join(tmpdir(), "client-build-"));
  temps.push(root);
  for (const path of [SCHEMA_FILE, ...VALUES_PACKAGES.map(valuesSchemaFile)]) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    cpSync(join(REPO_ROOT, path), join(root, path));
  }
  mkdirSync(join(root, "clients", slug), { recursive: true });
  writeFileSync(join(root, "clients", slug, "client.toml"), toml);
  writeFileSync(join(root, "clients", slug, "brand.toml"), brand);
  writeFileSync(join(root, "clients", slug, "copy.toml"), copy);
  const site = join(root, "apps", "site");
  mkdirSync(join(site, "public"), { recursive: true });
  return { root, site, slug };
}

function published(root, slug, path, text = "{}") {
  const file = join(root, "clients", slug, "published", path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
}

function clientValuesOf(site) {
  const text = readFileSync(join(site, "src", "generated", "client-values.ts"), "utf8");
  return JSON.parse(text.slice(text.indexOf("= {") + 2, text.lastIndexOf("}") + 1));
}

function routeFiles(site) {
  const app = join(site, "src", "app");
  return readdirSync(app, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(app.length + 1))
    .sort();
}

describe("the client build", () => {
  it("exits non-zero and names CLIENT when the env has no CLIENT", () => {
    const env = { ...process.env };
    delete env.CLIENT;
    const run = spawnSync(process.execPath, [SCRIPT], { env, encoding: "utf8" });
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain("CLIENT");
  });

  it("fails on an unknown key and names the key and the file", () => {
    const repo = tempRepo(CPC_TOML.replace("finder = true", "finder = true\nfinderr = true"));
    const file = join(repo.root, "clients", "cpc", "client.toml");
    expect(() => buildClient(repo)).toThrow(ClientBuildError);
    expect(() => buildClient(repo)).toThrow("- values.analyzer.finderr: is not a known key");
    expect(() => buildClient(repo)).toThrow(file);
  });

  it("fails on a [values] table of a package off the list and names the table", () => {
    const repo = tempRepo(
      CPC_TOML.replace("[values.analyzer]", "[values.waiver]\n\n[values.analyzer]"),
    );
    expect(() => buildClient(repo)).toThrow(
      "- values.waiver: names a package that is not in the package list",
    );
  });

  it("checks a [values] table with the schema of its package", () => {
    const repo = tempRepo(CPC_TOML.replace("finder = true", 'finder = "yes"'));
    expect(() => buildClient(repo)).toThrow("- values.analyzer.finder: must be boolean");
  });

  it("fails on a menu item for an omitted package and names the item and the package", () => {
    const toml = CPC_TOML.replace(
      '{ package = "week" },',
      '{ package = "week" },\n  { package = "waiver" },',
    );
    expect(() => buildClient(tempRepo(toml))).toThrow(
      /menu item for waiver names a package that is not in the package list/,
    );
  });

  it("writes one route file per package of the list, and no route of an omitted package", () => {
    const repo = tempRepo();
    published(repo.root, "cpc", "2026/week-06/page.json");
    published(repo.root, "cpc", "2026/managers.json");
    published(repo.root, "cpc", "2026/week-06/waiver.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toEqual([
      "(client)/[season]/[week]/page.tsx",
      "(client)/[season]/managers/[roster]/page.tsx",
      "(client)/[season]/managers/page.tsx",
      "(client)/[season]/page.tsx",
      "(client)/analyze/page.tsx",
      "(client)/ask/page.tsx",
      "(client)/rankings/page.tsx",
    ]);
  });

  it("writes the season rankings route when a season has a rankings file, and keeps /rankings/", () => {
    const repo = tempRepo();
    published(repo.root, "cpc", "2026/week-06/page.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).not.toContain("(client)/[season]/rankings/page.tsx");
    published(repo.root, "cpc", "2026/rankings.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toContain("(client)/[season]/rankings/page.tsx");
    expect(routeFiles(repo.site)).toContain("(client)/rankings/page.tsx");
  });

  it("gives cpc only the packages that the site renders, and imports each part from one of them", () => {
    const repo = tempRepo();
    buildClient(repo);
    const packages = clientValuesOf(repo.site).packages;
    expect(packages).toEqual([
      "week",
      "rankings",
      "managers",
      "analyzer",
      "midseason",
      "sim",
      "wrapped",
    ]);
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    const sources = [...registry.matchAll(/from "@\/app\/_routes\/([a-z]+)\//g)].map(
      (match) => match[1],
    );
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) expect(packages).toContain(source);
    expect(registry).toContain("export const homeBanners: HomeBanner[] = [simHomeBanner];");
  });

  it("gives the site the short league name of the [wrapped] table of brand.toml, with no space at either end", () => {
    const brand = CPC_BRAND.replace(
      'league = "Cornerstone League"',
      'league = "  Cornerstone League "',
    );
    const repo = tempRepo(CPC_TOML, "cpc", { brand });
    buildClient(repo);
    expect(clientValuesOf(repo.site).brand.league).toBe("Cornerstone League");
  });

  it("fails on a [wrapped] table with no league name, and on a blank one", () => {
    const none = tempRepo(CPC_TOML, "cpc", {
      brand: CPC_BRAND.replace('league = "Cornerstone League"\n', ""),
    });
    expect(() => buildClient(none)).toThrow("league");
    const blank = tempRepo(CPC_TOML, "cpc", {
      brand: CPC_BRAND.replace('league = "Cornerstone League"', 'league = "  "'),
    });
    expect(() => buildClient(blank)).toThrow("league");
  });

  it("gives each client of the repo its short league name", () => {
    for (const [slug, league] of [
      ["cpc", "Cornerstone League"],
      ["norcal", "NorCal Apex 6"],
    ]) {
      const text = readFileSync(join(REPO_ROOT, "clients", slug, "brand.toml"), "utf8");
      expect(text, slug).toContain(`league = "${league}"`);
    }
  });

  describe("the Wrapped home", () => {
    const toml = (packages, seasons = [2025]) =>
      [
        `packages = ${packages}`,
        'timezone = "America/New_York"',
        "front_door = true",
        "",
        ...seasons.flatMap((season) => [
          `[seasons.${season}]`,
          'provider = "sleeper"',
          'league_id = "1"',
          "",
        ]),
        "[menu]",
        "front_door_items = [",
        '  { page = "home", label = "Home" },',
        '  { package = "week" },',
        '  { package = "rankings", label = "Power Rankings" },',
        '  { package = "managers", label = "Managers" },',
        '  { package = "analyzer", label = "Trade Analyzer" },',
        "]",
        "",
      ].join("\n");
    const PACKAGES = '["week", "rankings", "managers", "analyzer", "wrapped"]';
    const FULL_MENU = [
      { page: "home", label: "Home" },
      { package: "week" },
      { package: "rankings", label: "Power Rankings" },
      { package: "managers", label: "Managers" },
      { package: "analyzer", label: "Trade Analyzer" },
    ];
    const WRAPPED_MENU = [
      { page: "home", label: "Home", note: "The season, wrapped" },
      { package: "week" },
      { package: "managers", label: "Managers" },
    ];
    const registryOf = (site) =>
      readFileSync(join(site, "src", "generated", "registry.ts"), "utf8");
    const finishedSeason = (repo) => {
      published(repo.root, repo.slug, "2025/week-17/page.json");
      published(repo.root, repo.slug, "2025/wrapped.json");
    };

    it("takes over the home page and keeps only Home, the weekly reports, and Managers in the menu when the current season has wrapped.json", () => {
      const repo = tempRepo(toml(PACKAGES), "wrapped-home");
      finishedSeason(repo);
      buildClient(repo);
      const registry = registryOf(repo.site);
      expect(registry).toContain(
        'import { HomeTakeover as wrappedHomeTakeover } from "@/app/_routes/wrapped/home";',
      );
      expect(registry).toContain(
        "export const homeTakeover: HomeTakeover | null = wrappedHomeTakeover;",
      );
      expect(clientValuesOf(repo.site).menu.items).toEqual(WRAPPED_MENU);
      expect(registry).not.toContain("wrappedMenuLink");
      expect(routeFiles(repo.site).filter((file) => file.includes("wrapped"))).toEqual([]);
    });

    it("keeps the front door and its menu for a season with no wrapped.json", () => {
      const repo = tempRepo(toml(PACKAGES), "no-wrapped-file");
      published(repo.root, repo.slug, "2025/week-17/page.json");
      buildClient(repo);
      expect(registryOf(repo.site)).toContain(
        "export const homeTakeover: HomeTakeover | null = null;",
      );
      expect(clientValuesOf(repo.site).menu.items).toEqual(FULL_MENU);
    });

    it("gives back the front door and its menu when the first week of the next season publishes", () => {
      const repo = tempRepo(toml(PACKAGES, [2025, 2026]), "next-season");
      finishedSeason(repo);
      buildClient(repo);
      expect(clientValuesOf(repo.site).season).toBe(2025);
      expect(registryOf(repo.site)).toContain("= wrappedHomeTakeover;");
      published(repo.root, repo.slug, "2026/week-01/page.json");
      buildClient(repo);
      expect(clientValuesOf(repo.site).season).toBe(2026);
      expect(registryOf(repo.site)).toContain(
        "export const homeTakeover: HomeTakeover | null = null;",
      );
      expect(clientValuesOf(repo.site).menu.items).toEqual(FULL_MENU);
    });

    it("gives each manager page the part of the wrapped package, and a client with no wrapped package neither part", () => {
      const repo = tempRepo(toml(PACKAGES), "manager-part");
      buildClient(repo);
      const registry = registryOf(repo.site);
      expect(registry).toContain(
        'import { ManagerPart as wrappedManagerPart } from "@/app/_routes/wrapped/manager-part";',
      );
      expect(registry).toContain(
        "export const managerParts: ManagerPart[] = [wrappedManagerPart];",
      );
      const without = tempRepo(toml('["week", "rankings", "managers", "analyzer"]'), "no-wrapped");
      finishedSeason(without);
      buildClient(without);
      const plain = registryOf(without.site);
      expect(plain).toContain("export const homeTakeover: HomeTakeover | null = null;");
      expect(plain).toContain("export const managerParts: ManagerPart[] = [];");
      expect(clientValuesOf(without.site).menu.items).toEqual(FULL_MENU);
    });
  });

  it("gives a client of the sim package the Announcement of the season sim on the home page", () => {
    const toml = [
      'packages = ["week", "sim"]',
      'timezone = "America/New_York"',
      "",
      "[seasons.2026]",
      'provider = "sleeper"',
      'league_id = "1"',
      "",
    ].join("\n");
    const repo = tempRepo(toml, "sim-home");
    buildClient(repo);
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    expect(registry).toContain(
      'import { HomeBanner as simHomeBanner } from "@/app/_routes/sim/home-banner";',
    );
    expect(registry).toContain("export const homeBanners: HomeBanner[] = [simHomeBanner];");
  });

  it("gives a client of the sim package the Sim tile on each week page, and a client without it none", () => {
    const toml = (packages) =>
      [
        `packages = ${packages}`,
        'timezone = "America/New_York"',
        "",
        "[seasons.2026]",
        'provider = "sleeper"',
        'league_id = "1"',
        "",
      ].join("\n");
    const withSim = tempRepo(toml('["week", "sim"]'), "sim-tile");
    buildClient(withSim);
    const registry = readFileSync(join(withSim.site, "src", "generated", "registry.ts"), "utf8");
    expect(registry).toContain(
      'import { weekTile as simWeekTile } from "@/app/_routes/sim/week-tile";',
    );
    expect(registry).toContain("export const weekTiles: WeekTile[] = [simWeekTile];");
    const weekOnly = tempRepo(toml('["week"]'), "week-only");
    buildClient(weekOnly);
    const plain = readFileSync(join(weekOnly.site, "src", "generated", "registry.ts"), "utf8");
    expect(plain).not.toContain("sim");
    expect(plain).toContain("export const weekTiles: WeekTile[] = [];");
  });

  it("starts each generated file with a GENERATED line that names the client file", () => {
    const repo = tempRepo();
    published(repo.root, "cpc", "2026/week-06/page.json");
    buildClient(repo);
    const files = [
      ...routeFiles(repo.site).map((path) => join(repo.site, "src", "app", path)),
      join(repo.site, "src", "generated", "registry.ts"),
      join(repo.site, "src", "generated", "client-values.ts"),
    ];
    for (const file of files) {
      expect(readFileSync(file, "utf8").split("\n")[0]).toBe(
        "// GENERATED by apps/site/scripts/client-build.mjs from clients/cpc/client.toml. Do not edit.",
      );
    }
    expect(
      readFileSync(join(repo.site, "src", "generated", "brand.css"), "utf8").split("\n")[0],
    ).toBe(
      "/* GENERATED by apps/site/scripts/client-build.mjs from clients/cpc/brand.toml. Do not edit. */",
    );
  });

  it("writes the waiver route when the list takes waiver and a week has a waiver file", () => {
    const repo = tempRepo(CPC_TOML.replace(/^packages = \[(.*)\]$/m, 'packages = [$1, "waiver"]'));
    published(repo.root, "cpc", "2026/week-06/page.json");
    published(repo.root, "cpc", "2026/week-06/waiver.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toContain("(client)/[season]/[week]/waiver/page.tsx");
    expect(readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8")).toContain(
      "@/app/_routes/waiver/menu",
    );
  });

  it("gives the registry no import line of an omitted package", () => {
    const repo = tempRepo();
    buildClient(repo);
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    expect(registry).not.toContain("waiver");
    expect(registry).toContain(
      'import { menuLink as rankingsMenuLink } from "@/app/_routes/rankings/menu";',
    );
    expect(registry).toContain("  rankings: rankingsMenuLink,");
    expect(registry).toContain("  week: weekMenuLink,");
  });

  it("gives the home page the analyzer tool through the registry only when the list takes analyzer", () => {
    const taken = tempRepo();
    buildClient({ ...taken, now: Date.parse("2026-11-23T12:00:00-05:00") });
    const withAnalyzer = readFileSync(join(taken.site, "src", "generated", "registry.ts"), "utf8");
    expect(withAnalyzer).toContain(
      'import { HomeTool as analyzerHomeTool } from "@/app/_routes/analyzer/home";',
    );
    expect(withAnalyzer).toContain(
      "export const homeTools: HomeTool[] = [analyzerHomeTool, managersHomeTool];",
    );

    const omitted = tempRepo(
      CPC_TOML.replace('"analyzer", ', "")
        .replaceAll('  { package = "analyzer", label = "Trade Analyzer" },\n', "")
        .replace("[values.analyzer]\nfinder = true\n", ""),
    );
    buildClient(omitted);
    const without = readFileSync(join(omitted.site, "src", "generated", "registry.ts"), "utf8");
    expect(without).not.toContain("analyzer");
    expect(without).toContain("export const homeTools: HomeTool[] = [managersHomeTool];");
  });

  describe("with Trades closed (AT-1, AT-2, AT-3, AT-8, AT-19, AT-25)", () => {
    const BEFORE_LOCK = Date.parse("2026-11-23T23:59:59-05:00");
    const AFTER_LOCK = Date.parse("2026-11-24T00:00:00-05:00");
    const read = (repo, ...path) => readFileSync(join(repo.site, ...path), "utf8");

    it("leaves the analyzer out of the menu, the home tools, and the Site answer, and keeps the managers row", () => {
      const repo = tempRepo();
      buildClient({ ...repo, now: AFTER_LOCK });
      const registry = read(repo, "src", "generated", "registry.ts");
      expect(registry).not.toContain("analyzer/home");
      expect(registry).not.toContain("analyzer/menu");
      expect(registry).not.toContain("analyzerSiteLine");
      expect(registry).not.toContain("  analyzer: analyzerMenuLink,");
      expect(registry).toContain("export const homeTools: HomeTool[] = [managersHomeTool];");
    });

    it("writes the closed page at /analyze/ in place of the analyzer page", () => {
      const repo = tempRepo();
      buildClient({ ...repo, now: AFTER_LOCK });
      const route = read(repo, "src", "app", "(client)", "analyze", "page.tsx");
      expect(route).toContain('from "@/app/_routes/analyzer/closed-page"');
      expect(route).not.toContain('"@/app/_routes/analyzer/page"');
    });

    it("keeps the analyzer in the menu, the home tools, and the route before the Lock", () => {
      const repo = tempRepo();
      buildClient({ ...repo, now: BEFORE_LOCK });
      const registry = read(repo, "src", "generated", "registry.ts");
      expect(registry).toContain("analyzer/home");
      expect(registry).toContain("  analyzer: analyzerMenuLink,");
      expect(registry).toContain("analyzerSiteLine");
      expect(read(repo, "src", "app", "(client)", "analyze", "page.tsx")).toContain(
        '"@/app/_routes/analyzer/page"',
      );
    });

    it("keeps the analyzer with a future Lock in a scratch copy of the values (AT-25)", () => {
      const repo = tempRepo(
        CPC_TOML.replace(/lock = .*\n/, 'lock = "2027-11-23T00:00:00-05:00"\n'),
      );
      buildClient({ ...repo, now: AFTER_LOCK });
      expect(read(repo, "src", "generated", "registry.ts")).toContain("analyzer/home");
    });

    it("keeps the analyzer of norcal after the CPC Lock and before its own Lock (AT-19)", () => {
      const toml = readFileSync(join(REPO_ROOT, "clients", "norcal", "client.toml"), "utf8");
      const repo = tempRepo(toml, "norcal");
      buildClient({ ...repo, now: AFTER_LOCK });
      expect(clientValuesOf(repo.site).tradesClosed).toBe(false);
      expect(read(repo, "src", "generated", "registry.ts")).toContain("analyzer/home");
      expect(read(repo, "src", "app", "(client)", "analyze", "page.tsx")).toContain(
        '"@/app/_routes/analyzer/page"',
      );
    });

    it("keeps the analyzer of a client with no Lock", () => {
      const repo = tempRepo(
        CPC_TOML.replace(/lock = .*\n/, "").replace(/deadline_week = .*\n/, ""),
      );
      buildClient({ ...repo, now: Date.parse("2027-06-01T12:00:00-04:00") });
      expect(read(repo, "src", "generated", "registry.ts")).toContain("analyzer/home");
    });
  });

  it("lists the home chapter of each package of the client in the order of the home page", () => {
    const repo = tempRepo();
    buildClient(repo);
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    const list = registry.slice(registry.indexOf("export const homeSections: HomeSections = ["));
    expect(list.split("\n").slice(0, 5)).toEqual([
      "export const homeSections: HomeSections = [",
      "  midseasonHomeSection,",
      "  rankingsHomeSection,",
      "  weekHomeSection,",
      "];",
    ]);
    expect(registry).toContain(
      'import { homeSection as rankingsHomeSection } from "@/app/_routes/rankings/home";',
    );
  });

  it("gives a test client with only week a week route, no rankings route, and no rankings line in the registry (AT-23)", () => {
    const toml = [
      'packages = ["week"]',
      'timezone = "America/New_York"',
      "",
      "[seasons.2026]",
      'provider = "sleeper"',
      'league_id = "1"',
      "",
    ].join("\n");
    const repo = tempRepo(toml, "week-only");
    published(repo.root, "week-only", "2026/week-06/page.json");
    published(repo.root, "week-only", "2026/rankings.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toEqual([
      "(client)/[season]/[week]/page.tsx",
      "(client)/[season]/page.tsx",
      "(client)/ask/page.tsx",
    ]);
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    expect(registry).not.toContain("rankings");
    expect(registry).toContain(
      'import { homeSection as weekHomeSection } from "@/app/_routes/week/home";',
    );
  });

  it("gives a client with midseason and sim the report route only with a published midseason file, and no menu link", () => {
    const toml = [
      'packages = ["week", "sim", "midseason"]',
      'timezone = "America/New_York"',
      "",
      "[seasons.2026]",
      'provider = "sleeper"',
      'league_id = "1"',
      "",
    ].join("\n");
    const repo = tempRepo(toml, "report");
    published(repo.root, "report", "2026/week-06/page.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toEqual([
      "(client)/[season]/[week]/page.tsx",
      "(client)/[season]/page.tsx",
      "(client)/ask/page.tsx",
    ]);
    published(repo.root, "report", "2026/midseason.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toEqual([
      "(client)/[season]/[week]/page.tsx",
      "(client)/[season]/midseason/page.tsx",
      "(client)/[season]/page.tsx",
      "(client)/ask/page.tsx",
    ]);
    const route = readFileSync(
      join(repo.site, "src", "app", "(client)", "[season]", "midseason", "page.tsx"),
      "utf8",
    );
    expect(route).toContain(
      'export { default, generateStaticParams, generateMetadata } from "@/app/_routes/midseason/page";',
    );
    expect(route).toContain("export const dynamicParams = false;");
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    expect(registry).toContain(
      'import { menuLink as midseasonMenuLink } from "@/app/_routes/midseason/menu";',
    );
    expect(registry).toContain('import { menuLink as simMenuLink } from "@/app/_routes/sim/menu";');
  });

  it("gives a client with sim the sim route only with a published week sim file", () => {
    const toml = [
      'packages = ["week", "sim"]',
      'timezone = "America/New_York"',
      "",
      "[seasons.2026]",
      'provider = "sleeper"',
      'league_id = "1"',
      "",
    ].join("\n");
    const repo = tempRepo(toml, "sim-page");
    published(repo.root, "sim-page", "2026/week-10/page.json");
    published(repo.root, "sim-page", "2026/sim.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toEqual([
      "(client)/[season]/[week]/page.tsx",
      "(client)/[season]/page.tsx",
      "(client)/ask/page.tsx",
    ]);
    published(repo.root, "sim-page", "2026/week-10/sim.json");
    buildClient(repo);
    expect(routeFiles(repo.site)).toEqual([
      "(client)/[season]/[week]/page.tsx",
      "(client)/[season]/page.tsx",
      "(client)/[season]/sim/page.tsx",
      "(client)/ask/page.tsx",
    ]);
    const route = readFileSync(
      join(repo.site, "src", "app", "(client)", "[season]", "sim", "page.tsx"),
      "utf8",
    );
    expect(route).toContain(
      'export { default, generateStaticParams, generateMetadata } from "@/app/_routes/sim/page";',
    );
    expect(route).toContain("export const dynamicParams = false;");
  });

  it("lists the home part of midseason first, so its takeover and its tile reach the home page", () => {
    const toml = [
      'packages = ["week", "rankings", "midseason"]',
      'timezone = "America/New_York"',
      "",
      "[seasons.2026]",
      'provider = "sleeper"',
      'league_id = "1"',
      "",
    ].join("\n");
    const repo = tempRepo(toml, "report");
    buildClient(repo);
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    expect(registry).toContain(
      'import { homeSection as midseasonHomeSection } from "@/app/_routes/midseason/home";',
    );
    const list = registry.slice(registry.indexOf("export const homeSections: HomeSections = ["));
    expect(list.split("\n").slice(1, 4)).toEqual([
      "  midseasonHomeSection,",
      "  rankingsHomeSection,",
      "  weekHomeSection,",
    ]);
  });

  it("gives a client with no home section an empty list with its type", () => {
    const toml = [
      'packages = ["waiver"]',
      'timezone = "America/New_York"',
      "",
      "[seasons.2026]",
      'provider = "sleeper"',
      'league_id = "1"',
      "",
    ].join("\n");
    const repo = tempRepo(toml, "waiver-only");
    buildClient(repo);
    const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
    expect(registry).toContain("export const homeSections: HomeSections = [\n];");
  });

  it("reads the clients of the repo, or of the root that CLIENT_ROOT names", () => {
    expect(clientRoot({})).toBe(REPO_ROOT);
    expect(clientRoot({ CLIENT_ROOT: "/tmp/a-test-repo" })).toBe("/tmp/a-test-repo");
  });

  it("reads the build clock from BUILD_NOW, or the real clock with none", () => {
    expect(buildNow({ BUILD_NOW: "2026-11-21T09:55:00-05:00" })).toBe(
      Date.parse("2026-11-21T09:55:00-05:00"),
    );
    const before = Date.now();
    const now = buildNow({});
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
    expect(() => buildNow({ BUILD_NOW: "yesterday" })).toThrow(ClientBuildError);
  });

  it("writes the finder value, the usage code, and the newest season table with no published week into the client values", () => {
    const repo = tempRepo(
      CPC_TOML.replace(
        "[seasons.2026]",
        '[seasons.2025]\nprovider = "sleeper"\nleague_id = "1"\n\n[seasons.2026]',
      ),
    );
    buildClient(repo);
    const text = readFileSync(join(repo.site, "src", "generated", "client-values.ts"), "utf8");
    expect(text).toContain('"finder": true');
    expect(text).toContain('"usageCode": "cpcfantasy"');
    expect(text).toContain('"season": 2026');
  });

  it("writes the Lock of client.toml into the client values as ms since the epoch, or null with none (AT-50)", () => {
    const repo = tempRepo();
    buildClient(repo);
    expect(clientValuesOf(repo.site).lock).toBe(Date.parse("2026-11-24T05:00:00Z"));
    const none = tempRepo(CPC_TOML.replace(/lock = .*\n/, ""));
    buildClient(none);
    expect(clientValuesOf(none.site).lock).toBeNull();
  });

  it("writes the newest season with a published week, not a newer table, with its league id and managers routes", () => {
    const repo = tempRepo(
      CPC_TOML.replace(
        "[seasons.2026]",
        '[seasons.2027]\nprovider = "sleeper"\nleague_id = "2"\n\n[seasons.2026]',
      ),
    );
    published(repo.root, "cpc", "2026/week-13/page.json");
    published(repo.root, "cpc", "2026/managers.json");
    published(repo.root, "cpc", "2027/rankings.json");
    buildClient(repo);
    expect(clientValuesOf(repo.site)).toMatchObject({
      season: 2026,
      leagueId: "1386167364424318976",
    });
    expect(routeFiles(repo.site)).toContain("(client)/[season]/managers/page.tsx");
    published(repo.root, "cpc", "2027/week-01/page.json");
    buildClient(repo);
    expect(clientValuesOf(repo.site)).toMatchObject({
      season: 2027,
      firstSeason: 2026,
      leagueId: "2",
    });
    expect(routeFiles(repo.site)).toContain("(client)/[season]/managers/page.tsx");
  });

  it("writes the league id of the newest season table into the client values, for the Live names", () => {
    const repo = tempRepo(
      CPC_TOML.replace(
        "[seasons.2026]",
        '[seasons.2025]\nprovider = "sleeper"\nleague_id = "1"\n\n[seasons.2026]',
      ),
    );
    buildClient(repo);
    expect(clientValuesOf(repo.site).leagueId).toBe("1386167364424318976");
  });

  it("writes tradesClosed from the Lock and the build clock, and false with no Lock", () => {
    const repo = tempRepo();
    buildClient({ ...repo, now: Date.parse("2026-11-23T23:59:59-05:00") });
    expect(clientValuesOf(repo.site).tradesClosed).toBe(false);
    buildClient({ ...repo, now: Date.parse("2026-11-24T00:00:00-05:00") });
    expect(clientValuesOf(repo.site).tradesClosed).toBe(true);
    const none = tempRepo(CPC_TOML.replace(/lock = .*\n/, ""));
    buildClient({ ...none, now: Date.parse("2027-06-01T12:00:00-04:00") });
    expect(clientValuesOf(none.site).tradesClosed).toBe(false);
  });

  it("writes deadlineWeek from deadline_week, false by default", () => {
    const repo = tempRepo();
    buildClient(repo);
    expect(clientValuesOf(repo.site).deadlineWeek).toBe(true);
    const plain = tempRepo(CPC_TOML.replace(/deadline_week = .*\n/, ""));
    buildClient(plain);
    expect(clientValuesOf(plain.site).deadlineWeek).toBe(false);
  });

  it("fails on a Lock with no UTC offset and names the key", () => {
    const repo = tempRepo(CPC_TOML.replace(/lock = .*\n/, 'lock = "2026-11-24T00:00:00"\n'));
    expect(() => buildClient(repo)).toThrow("- seasons.2026.lock:");
  });

  it("fails on a Lock or a deadline_week under [values.analyzer] and names the season table", () => {
    const repo = tempRepo(
      CPC_TOML.replace(
        "finder = true",
        'finder = true\nlock = "2026-11-24T00:00:00-05:00"\ndeadline_week = true',
      ),
    );
    expect(() => buildClient(repo)).toThrow(
      "- values.analyzer.lock: sits in the season table. Move it to [seasons.2026].\n" +
        "- values.analyzer.deadline_week: sits in the season table. Move it to [seasons.2026].",
    );
  });

  it("takes the Lock and deadline_week of the current season only", () => {
    const repo = tempRepo(
      CPC_TOML.replace(
        "[seasons.2026]",
        '[seasons.2027]\nprovider = "sleeper"\nleague_id = "2"\n\n[seasons.2026]',
      ),
    );
    published(repo.root, "cpc", "2026/week-13/page.json");
    const after2026Lock = Date.parse("2027-09-15T12:00:00-04:00");
    buildClient({ ...repo, now: after2026Lock });
    expect(clientValuesOf(repo.site)).toMatchObject({
      season: 2026,
      lock: Date.parse("2026-11-24T05:00:00Z"),
      tradesClosed: true,
      deadlineWeek: true,
    });
    published(repo.root, "cpc", "2027/week-01/page.json");
    buildClient({ ...repo, now: after2026Lock });
    expect(clientValuesOf(repo.site)).toMatchObject({
      season: 2027,
      lock: null,
      tradesClosed: false,
      deadlineWeek: false,
    });
  });

  it("writes the menu items of client.toml into the client values", () => {
    const repo = tempRepo();
    buildClient(repo);
    const menu = clientValuesOf(repo.site).menu;
    expect(menu).toEqual({
      items: [
        { page: "home", label: "Home" },
        { package: "week" },
        { package: "rankings", label: "Power Rankings" },
        { package: "sim" },
        { package: "midseason", label: "Midseason Report" },
        { package: "managers", label: "Managers" },
        { package: "analyzer", label: "Trade Analyzer" },
      ],
    });
  });

  const FRONT_DOOR_MENU = {
    items: [
      { page: "home", label: "Home" },
      { package: "week" },
      { package: "rankings", label: "Power Rankings" },
      { package: "sim" },
      { package: "managers", label: "Managers" },
      { package: "analyzer", label: "Trade Analyzer" },
    ],
  };

  function repoClient(slug, on, race = false) {
    const toml = readFileSync(join(REPO_ROOT, "clients", slug, "client.toml"), "utf8");
    expect(toml, slug).toContain("front_door = true");
    expect(toml, slug).toContain("page = false");
    const door = on ? toml : toml.replace("front_door = true", "front_door = false");
    return tempRepo(race ? door.replace("page = false", "page = true") : door, slug);
  }

  it("gives each client of the repo the menu of main when the front door is turned off (ticket 43)", () => {
    const menus = {
      cpc: [
        { page: "home", label: "Home" },
        { package: "week" },
        { package: "rankings", label: "Power Rankings" },
        { package: "sim" },
        { package: "midseason", label: "Midseason Report" },
        { package: "managers", label: "Managers" },
        { package: "analyzer", label: "Trade Analyzer" },
      ],
      norcal: [
        { page: "home" },
        { package: "week" },
        { package: "rankings" },
        { package: "managers" },
        { package: "analyzer" },
        { package: "midseason" },
        { package: "sim" },
      ],
    };
    for (const slug of ["cpc", "norcal"]) {
      const repo = repoClient(slug, false);
      buildClient(repo);
      const values = clientValuesOf(repo.site);
      expect(values.frontDoor, slug).toBe(false);
      expect(values.menu, slug).toEqual({ items: menus[slug] });
    }
  });

  it("has the front door on in each client of the repo, with no /ask/ route", () => {
    for (const slug of ["cpc", "norcal"]) {
      const repo = repoClient(slug, true);
      buildClient(repo);
      expect(clientValuesOf(repo.site).frontDoor, slug).toBe(true);
      expect(
        routeFiles(repo.site).filter((path) => path.includes("ask")),
        slug,
      ).toEqual([]);
    }
  });

  it("gives each client of the repo Home, the week, Power Rankings, Season sim, Managers, and Trade Analyzer with the front door on (AT-48, AT-50)", () => {
    for (const slug of ["cpc", "norcal"]) {
      const repo = repoClient(slug, true);
      buildClient(repo);
      const values = clientValuesOf(repo.site);
      expect(values.frontDoor, slug).toBe(true);
      expect(values.menu, slug).toEqual(FRONT_DOOR_MENU);
    }
  });

  it("builds the hidden /ask/ route with the front door off, and no /ask/ route with it on (ticket 43)", () => {
    const off = repoClient("cpc", false);
    buildClient(off);
    expect(routeFiles(off.site)).toContain("(client)/ask/page.tsx");
    const route = readFileSync(join(off.site, "src", "app", "(client)", "ask", "page.tsx"), "utf8");
    expect(route).toContain('export { default, metadata } from "@/app/_routes/ask/page";');
    const on = repoClient("cpc", true);
    buildClient(on);
    expect(routeFiles(on.site).filter((path) => path.includes("ask"))).toEqual([]);
  });

  it("writes a _redirects rule that sends /ask and /ask/ to / with the front door on, and none with it off", () => {
    const on = repoClient("cpc", true);
    buildClient(on);
    const rules = readFileSync(join(on.site, "public", "_redirects"), "utf8").split("\n");
    expect(rules).toContain("/ask / 301");
    expect(rules).toContain("/ask/ / 301");
    const off = repoClient("cpc", false);
    buildClient(off);
    expect(existsSync(join(off.site, "public", "_redirects"))).toBe(false);
  });

  it("hides The Race of each client of the repo: no route, menu link, home banner, week tile, or redirect", () => {
    for (const slug of ["cpc", "norcal"]) {
      const repo = repoClient(slug, true);
      published(repo.root, slug, "2026/week-10/page.json");
      published(repo.root, slug, "2026/week-10/sim.json");
      buildClient(repo);
      expect(
        routeFiles(repo.site).filter((path) => path.includes("sim")),
        slug,
      ).toEqual([]);
      expect(clientValuesOf(repo.site).simPage, slug).toBe(false);
      const registry = readFileSync(join(repo.site, "src", "generated", "registry.ts"), "utf8");
      expect(registry, slug).not.toContain("simMenuLink");
      expect(registry, slug).not.toContain("sim/home-banner");
      expect(registry, slug).not.toContain("sim/week-tile");
      const rules = readFileSync(join(repo.site, "public", "_redirects"), "utf8");
      expect(rules, slug).not.toContain("sim");
    }
  });

  it("writes a _redirects rule that sends each old season URL of the report and The Race to its new URL", () => {
    for (const on of [true, false]) {
      const repo = repoClient("cpc", on, true);
      published(repo.root, "cpc", "2026/week-10/page.json");
      published(repo.root, "cpc", "2026/week-10/sim.json");
      published(repo.root, "cpc", "2026/midseason.json");
      buildClient(repo);
      const rules = readFileSync(join(repo.site, "public", "_redirects"), "utf8").split("\n");
      expect(rules).toContain("/midseason/2026 /2026/midseason/ 301");
      expect(rules).toContain("/midseason/2026/ /2026/midseason/ 301");
      expect(rules).toContain("/sim/2026 /2026/sim/ 301");
      expect(rules).toContain("/sim/2026/ /2026/sim/ 301");
      expect(rules.some((rule) => rule.startsWith("/ask"))).toBe(on);
    }
  });

  it("takes the front door as off when client.toml omits it", () => {
    const repo = tempRepo(CPC_TOML.replace("front_door = false\n", ""));
    buildClient(repo);
    expect(clientValuesOf(repo.site).frontDoor).toBe(false);
    expect(routeFiles(repo.site)).toContain("(client)/ask/page.tsx");
  });

  it("fails on a front door that is not true or false, and on a front door menu item off the package list", () => {
    expect(() =>
      buildClient(tempRepo(CPC_TOML.replace("front_door = false", 'front_door = "yes"'))),
    ).toThrow("- front_door: must be boolean");
    const omitted = tempRepo(
      CPC_TOML.replace(
        "front_door_items = [\n",
        'front_door_items = [\n  { package = "waiver" },\n',
      ),
    );
    expect(() => buildClient(omitted)).toThrow(
      "- menu.front_door_items: The menu item for waiver names a package that is not in the package list.",
    );
  });

  it("gives a test client with a [menu] of no items Home, then the items of the package list (AT-16)", () => {
    const toml = [
      'packages = ["week", "waiver", "rankings"]',
      'timezone = "America/Los_Angeles"',
      "",
      "[seasons.2026]",
      'provider = "sleeper"',
      'league_id = "1"',
      "",
      "[menu]",
      "",
    ].join("\n");
    const repo = tempRepo(toml, "plain-client");
    buildClient(repo);
    const values = clientValuesOf(repo.site);
    expect(values.menu).toEqual({
      items: [
        { page: "home" },
        { package: "week" },
        { package: "waiver" },
        { package: "rankings" },
      ],
    });
    expect(values.usageCode).toBeNull();
  });

  it("gives a client with no [menu] Home and the items of the package list", () => {
    const toml = CPC_TOML.slice(0, CPC_TOML.indexOf("# Each item names"));
    const repo = tempRepo(toml);
    buildClient(repo);
    expect(clientValuesOf(repo.site).menu).toEqual({
      items: [
        { page: "home" },
        { package: "week" },
        { package: "rankings" },
        { package: "managers" },
        { package: "analyzer" },
        { package: "midseason" },
        { package: "sim" },
      ],
    });
  });

  it("fails on a layout key of [menu] and names the key, because the look owns the navigation (AT-13)", () => {
    const repo = tempRepo(CPC_TOML.replace("[menu]\n", '[menu]\nlayout = "hamburger"\n'));
    expect(() => buildClient(repo)).toThrow(ClientBuildError);
    expect(() => buildClient(repo)).toThrow("- menu.layout: is not a known key");
    expect(() => buildClient(repo)).toThrow(join(repo.root, "clients", "cpc", "client.toml"));
  });

  it("keeps no layout key in the [menu] of a client of the repo (AT-13)", () => {
    for (const slug of readdirSync(join(REPO_ROOT, "clients"))) {
      const file = join(REPO_ROOT, "clients", slug, "client.toml");
      if (existsSync(file)) expect(readFileSync(file, "utf8"), slug).not.toMatch(/^\s*layout\s*=/m);
    }
  });

  it("copies only the published data of the client into public/, and drops a season of an earlier build", () => {
    const repo = tempRepo();
    published(repo.root, "cpc", "2026/week-06/page.json", '{"week":6}');
    published(repo.root, "other", "2026/week-07/page.json");
    mkdirSync(join(repo.site, "public", "2019"), { recursive: true });
    mkdirSync(join(repo.site, "public", "images"), { recursive: true });
    writeFileSync(join(repo.site, "public", "images", "logo.png"), "png");
    buildClient(repo);
    expect(readFileSync(join(repo.site, "public", "2026", "week-06", "page.json"), "utf8")).toBe(
      '{"week":6}',
    );
    expect(existsSync(join(repo.site, "public", "2026", "week-07"))).toBe(false);
    expect(existsSync(join(repo.site, "public", "2019"))).toBe(false);
    expect(existsSync(join(repo.site, "public", "images", "logo.png"))).toBe(true);
  });

  it("fails on a client folder that does not exist and names the folder", () => {
    const repo = tempRepo();
    expect(() => buildClient({ ...repo, slug: "nope" })).toThrow(/clients\/nope/);
  });

  it("writes the brand CSS of the client: the light set first, then the dark set under .dark", () => {
    const repo = tempRepo();
    buildClient(repo);
    const css = readFileSync(join(repo.site, "src", "generated", "brand.css"), "utf8");
    const theme = css.slice(css.indexOf("@theme static {"), css.indexOf(".dark {"));
    expect(theme).toContain("--color-page: #f4f4f4;");
    expect(theme).toContain("--color-ink: #141414;");
    expect(css.slice(css.indexOf(".dark {"))).toContain("--color-page: #141414;");
    expect(css).not.toMatch(/--(font|radius)-/);
    expect(css).not.toContain("@font-face");
  });

  it("fails on a brand with a missing base role and names the role and the file", () => {
    const repo = tempRepo(CPC_TOML, "cpc", { brand: CPC_BRAND.replace('muted = "#666666"\n', "") });
    expect(() => buildClient(repo)).toThrow(ClientBuildError);
    expect(() => buildClient(repo)).toThrow(/- light\.muted: is required/);
    expect(() => buildClient(repo)).toThrow(join(repo.root, "clients", "cpc", "brand.toml"));
  });

  it("fails on a brand with an unknown role and names the role", () => {
    const brand = CPC_BRAND.replace("[light]\n", '[light]\nhighlight = "#ffff00"\n');
    expect(() => buildClient(tempRepo(CPC_TOML, "cpc", { brand }))).toThrow(
      /- light\.highlight: is not a known key/,
    );
  });

  it("fails on a brand with an unknown derived role and names the role", () => {
    const brand = CPC_BRAND.replace("[light.derived]\n", '[light.derived]\nglow = "#ffff00"\n');
    expect(() => buildClient(tempRepo(CPC_TOML, "cpc", { brand }))).toThrow(
      /- light\.derived\.glow: is not a known key/,
    );
  });

  it("fails on a client with no brand.toml and names the file", () => {
    const repo = tempRepo();
    rmSync(join(repo.root, "clients", "cpc", "brand.toml"));
    expect(() => buildClient(repo)).toThrow(/No brand\.toml for the client cpc/);
  });

  it("writes the sets of the brand and the words of copy.toml into the client values", () => {
    const repo = tempRepo();
    buildClient(repo);
    const values = clientValuesOf(repo.site);
    expect(values.brand.sets).toEqual(["light", "dark"]);
    expect(values.copy).toEqual({
      siteName: "Cornerstone Fantasy Football League",
      masthead: "Cornerstone Fantasy Football League",
      tagline: "League Weekly",
    });
  });

  it.each(["light", "dark"])(
    "fails on a brand with no %s set and names the set and the file (AT-37)",
    (set) => {
      const start = CPC_BRAND.indexOf(`[${set}]`);
      const end = set === "light" ? CPC_BRAND.indexOf("[dark]") : CPC_BRAND.length;
      const repo = tempRepo(CPC_TOML, "cpc", {
        brand: CPC_BRAND.slice(0, start) + CPC_BRAND.slice(end),
      });
      expect(() => buildClient(repo)).toThrow(ClientBuildError);
      expect(() => buildClient(repo)).toThrow(new RegExp(`- ${set}: is required`));
      expect(() => buildClient(repo)).toThrow(join(repo.root, "clients", "cpc", "brand.toml"));
    },
  );

  it("copies the logo of assets/ into the site and names its src, and gives null with no logo", () => {
    const repo = tempRepo();
    mkdirSync(join(repo.root, "clients", "cpc", "assets"), { recursive: true });
    writeFileSync(join(repo.root, "clients", "cpc", "assets", "logo.png"), "png");
    buildClient(repo);
    expect(clientValuesOf(repo.site).brand.logo).toBe("/brand/logo.png");
    expect(readFileSync(join(repo.site, "public", "brand", "logo.png"), "utf8")).toBe("png");
    rmSync(join(repo.root, "clients", "cpc", "assets", "logo.png"));
    buildClient(repo);
    expect(clientValuesOf(repo.site).brand.logo).toBeNull();
    expect(existsSync(join(repo.site, "public", "brand", "logo.png"))).toBe(false);
  });

  it.each([
    ["a [fonts] table", '[fonts]\nbody = "Inter, sans-serif"\n\n', "fonts"],
    ["a card radius", 'radius_card = "8px"\n\n', "radius_card"],
    ["a small radius", 'radius_small = "3px"\n\n', "radius_small"],
  ])("fails on a brand with %s and names the key and the file (AT-37)", (_, stale, key) => {
    const repo = tempRepo(CPC_TOML, "cpc", {
      brand: CPC_BRAND.replace("[light]\n", `${stale}[light]\n`),
    });
    expect(() => buildClient(repo)).toThrow(ClientBuildError);
    expect(() => buildClient(repo)).toThrow(new RegExp(`- ${key}: is not a known key`));
    expect(() => buildClient(repo)).toThrow(join(repo.root, "clients", "cpc", "brand.toml"));
  });

  it("fails on a copy.toml with no site name and names the key", () => {
    const repo = tempRepo(CPC_TOML, "cpc", { copy: CPC_COPY.replace(/^site_name = .*\n/m, "") });
    expect(() => buildClient(repo)).toThrow(/- site_name: is required/);
  });

  it("writes a wrangler config that names the Worker cpc and serves the export of the site as static assets", () => {
    const repo = tempRepo();
    buildClient(repo);
    const text = readFileSync(join(repo.site, "wrangler.jsonc"), "utf8");
    const [first, ...rest] = text.split("\n");
    expect(first).toBe(
      "// GENERATED by apps/site/scripts/client-build.mjs from clients/cpc/client.toml. Do not edit.",
    );
    const config = JSON.parse(rest.join("\n"));
    expect(config.name).toBe("cpc");
    expect(join(repo.site, config.assets.directory)).toBe(join(repo.site, "out"));
    expect(config.assets.not_found_handling).toBe("404-page");
    expect(config).not.toHaveProperty("main");
    expect(config).not.toHaveProperty("routes");
    expect(config).not.toHaveProperty("route");
  });

  it("names the Worker of each client by its slug", () => {
    const repo = tempRepo(CPC_TOML, "norcal");
    buildClient(repo);
    const text = readFileSync(join(repo.site, "wrangler.jsonc"), "utf8");
    expect(JSON.parse(text.slice(text.indexOf("\n") + 1)).name).toBe("norcal");
  });
});
