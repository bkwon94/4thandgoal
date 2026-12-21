import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import { parse } from "smol-toml";
import { tradesClosed } from "../src/lib/trades-closed.ts";
import { BRAND_SCHEMA, brandCss, COPY_SCHEMA, setsOf } from "@cpc/design/brand/brand.ts";

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SITE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");

export function clientRoot(env) {
  return env.CLIENT_ROOT ?? REPO_ROOT;
}
export function buildNow(env) {
  if (env.BUILD_NOW === undefined) return Date.now();
  const now = Date.parse(env.BUILD_NOW);
  if (Number.isNaN(now)) {
    throw new ClientBuildError(
      `BUILD_NOW must be a time with a UTC offset, such as 2026-11-21T09:55:00-05:00. Got "${env.BUILD_NOW}".`,
    );
  }
  return now;
}
export const SCHEMA_FILE = join(
  "packages",
  "league",
  "python",
  "src",
  "league",
  "client.schema.json",
);

export function valuesSchemaFile(name) {
  return join("packages", name, "python", "src", name, "values.schema.json");
}

export class ClientBuildError extends Error {}

function ruleLine(error, prefix = []) {
  const where = [...prefix, ...error.instancePath.split("/").filter(Boolean)];
  if (error.keyword === "additionalProperties") {
    return `- ${[...where, error.params.additionalProperty].join(".")}: is not a known key`;
  }
  if (error.keyword === "required")
    return `- ${[...where, error.params.missingProperty].join(".")}: is required`;
  return `- ${where.join(".") || "the file"}: ${error.message}`;
}

function readChecked(root, slug, name, schema) {
  const file = join(root, "clients", slug, name);
  if (!existsSync(file))
    throw new ClientBuildError(`No ${name} for the client ${slug} at ${file}.`);
  let values;
  try {
    values = parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new ClientBuildError(`${file} is not valid TOML: ${error.message}`);
  }
  const lines = schemaLines(schema, values);
  if (lines.length > 0) throw new ClientBuildError(`${file} breaks a rule:\n${lines.join("\n")}`);
  return values;
}

function schemaLines(schema, values, prefix = []) {
  const check = new Ajv({ allErrors: true }).compile(schema);
  if (check(values)) return [];
  return [...new Set(check.errors.map((error) => ruleLine(error, prefix)))];
}

const SEASON_KEYS = ["lock", "deadline_week"];

function tableLines(root, values, season) {
  const taken = ["league", ...values.packages];
  const lines = [];
  for (const [name, table] of Object.entries(values.values ?? {})) {
    for (const key of SEASON_KEYS.filter((key) => key in table))
      lines.push(
        `- values.${name}.${key}: sits in the season table. Move it to [seasons.${season}].`,
      );
    if (!taken.includes(name)) {
      lines.push(`- values.${name}: names a package that is not in the package list`);
      continue;
    }
    const rest = Object.fromEntries(
      Object.entries(table).filter(([key]) => !SEASON_KEYS.includes(key)),
    );
    const schema = JSON.parse(readFileSync(join(root, valuesSchemaFile(name)), "utf8"));
    lines.push(...schemaLines(schema, rest, ["values", name]));
  }
  return lines;
}

export function readClient(root, slug) {
  const file = join(root, "clients", slug, "client.toml");
  const values = readChecked(
    root,
    slug,
    "client.toml",
    JSON.parse(readFileSync(join(root, SCHEMA_FILE), "utf8")),
  );
  const omitted = ["items", "front_door_items"].flatMap((list) =>
    (values.menu?.[list] ?? [])
      .filter((item) => item.package !== undefined && !values.packages.includes(item.package))
      .map(
        (item) =>
          `- menu.${list}: The menu item for ${item.package} names a package that is not in the package list.`,
      ),
  );
  const season = currentSeason(
    join(root, "clients", slug, "published"),
    Object.keys(values.seasons).map(Number),
  );
  const lines = [...omitted, ...tableLines(root, values, season)];
  if (lines.length > 0) throw new ClientBuildError(`${file} breaks a rule:\n${lines.join("\n")}`);
  return values;
}

export function readBrand(root, slug) {
  return readChecked(root, slug, "brand.toml", BRAND_SCHEMA);
}

export function readCopy(root, slug) {
  return readChecked(root, slug, "copy.toml", COPY_SCHEMA);
}

const ROUTE_GROUP = join("src", "app", "(client)");
const GENERATED_DIR = join("src", "generated");
const BRAND_DIR = join("public", "brand");

const LOGO = /^logo\.(png|svg|webp|jpg)$/;

const SEASON = /^\d{4}$/;

function hasFile(dir, test) {
  if (!existsSync(dir)) return false;
  return readdirSync(dir, { recursive: true }).some((path) => test(String(path)));
}

const PUBLISHED_WEEK = /^week-\d{2}[\\/]page\.json$/;

export function currentSeason(published, seasons) {
  const withWeek = seasons.filter((season) =>
    hasFile(join(published, String(season)), (path) => PUBLISHED_WEEK.test(path)),
  );
  return Math.max(...(withWeek.length > 0 ? withWeek : seasons));
}

// WARNING: Next.js reads the route segment config with no import, so dynamicParams must stay a literal in each route file.
const ROUTES = {
  week: [
    {
      path: "[season]/[week]/page.tsx",
      source: "@/app/_routes/week/page",
      exports: ["default", "generateStaticParams", "generateMetadata"],
      dynamic: true,
      needs: (published) => hasFile(published, (path) => path.endsWith("page.json")),
    },
    {
      path: "[season]/page.tsx",
      source: "@/app/_routes/season/page",
      exports: ["default", "generateStaticParams", "generateMetadata"],
      dynamic: true,
      needs: (published) => hasFile(published, (path) => path.endsWith("page.json")),
    },
  ],
  rankings: [
    {
      path: "rankings/page.tsx",
      source: "@/app/_routes/rankings/page",
      exports: ["default", "metadata"],
    },
    {
      path: "[season]/rankings/page.tsx",
      source: "@/app/_routes/rankings/season-page",
      exports: ["default", "generateStaticParams", "metadata"],
      dynamic: true,
      needs: (published) => hasSeasonFile(published, "rankings.json"),
    },
  ],
  managers: [
    {
      path: "[season]/managers/page.tsx",
      source: "@/app/_routes/managers/page",
      exports: ["default", "generateStaticParams", "metadata"],
      dynamic: true,
      needs: (published) => hasSeasonFile(published, "managers.json"),
    },
    {
      path: "[season]/managers/[roster]/page.tsx",
      source: "@/app/_routes/managers/manager-page",
      exports: ["default", "generateStaticParams", "generateMetadata"],
      dynamic: true,
      needs: (published) => hasSeasonFile(published, "managers.json"),
    },
  ],
  waiver: [
    {
      path: "[season]/[week]/waiver/page.tsx",
      source: "@/app/_routes/waiver/page",
      exports: ["default", "generateStaticParams", "metadata"],
      dynamic: true,
      needs: (published) => hasFile(published, (path) => path.endsWith("waiver.json")),
    },
  ],
  analyzer: [
    {
      path: "analyze/page.tsx",
      source: "@/app/_routes/analyzer/page",
      exports: ["default", "metadata"],
    },
  ],
  sim: [
    {
      path: "[season]/sim/page.tsx",
      source: "@/app/_routes/sim/page",
      exports: ["default", "generateStaticParams", "generateMetadata"],
      dynamic: true,
      needs: (published) =>
        hasFile(published, (path) => /(^|[\\/])week-\d{2}[\\/]sim\.json$/.test(path)),
    },
  ],
  midseason: [
    {
      path: "[season]/midseason/page.tsx",
      source: "@/app/_routes/midseason/page",
      exports: ["default", "generateStaticParams", "generateMetadata"],
      dynamic: true,
      needs: (published) => hasFile(published, (path) => path.endsWith("midseason.json")),
    },
  ],
};

const CLOSED_ROUTES = {
  analyzer: [
    {
      path: "analyze/page.tsx",
      source: "@/app/_routes/analyzer/closed-page",
      exports: ["default", "metadata"],
    },
  ],
};

function closedPackages(values, season, now) {
  return tradesClosed(lockOf(values, season), now) ? ["analyzer"] : [];
}

function simPageOf(values) {
  return values.values?.sim?.page ?? true;
}

function hiddenPackages(values) {
  return simPageOf(values) ? [] : ["sim"];
}

const HOME_TOOLS = {
  analyzer: "@/app/_routes/analyzer/home",
  managers: "@/app/_routes/managers/home",
};

const ASK_ROUTE = {
  path: "ask/page.tsx",
  source: "@/app/_routes/ask/page",
  exports: ["default", "metadata"],
};

const HOME_BANNERS = {
  sim: "@/app/_routes/sim/home-banner",
};

const HOME_TAKEOVERS = { wrapped: "@/app/_routes/wrapped/home" };

const MANAGER_PARTS = { wrapped: "@/app/_routes/wrapped/manager-part" };

const WRAPPED_MENU = ["week", "managers"];

const WRAPPED_HOME_NOTE = "The season, wrapped";

const NO_PAGE = ["wrapped"];

const WEEK_TILES = { sim: "@/app/_routes/sim/week-tile" };

function hasSeasonFile(published, name) {
  if (!existsSync(published)) return false;
  return readdirSync(published).some(
    (season) => SEASON.test(season) && existsSync(join(published, season, name)),
  );
}

function headerLine(slug) {
  return `// GENERATED by apps/site/scripts/client-build.mjs from clients/${slug}/client.toml. Do not edit.`;
}

function routeText(slug, route) {
  const lines = [
    headerLine(slug),
    `export { ${route.exports.join(", ")} } from "${route.source}";`,
  ];
  if (route.dynamic) {
    lines.push(
      "// The export is static, so a param with no published file at build time has no page.",
    );
    lines.push("export const dynamicParams = false;");
  }
  return `${lines.join("\n")}\n`;
}

const HOME_SECTIONS = ["midseason", "rankings", "week"];

const SITE_LINES = ["week", "rankings", "managers", "analyzer", "midseason", "sim"];

function registryText(slug, values, closed = [], hidden = [], wrappedHome = false) {
  const open = values.packages.filter((name) => !closed.includes(name));
  const linked = open.filter((name) => !hidden.includes(name) && !NO_PAGE.includes(name));
  const shown = values.packages.filter((name) => !hidden.includes(name));
  const tools = Object.keys(HOME_TOOLS).filter((name) => open.includes(name));
  const home = HOME_SECTIONS.filter((name) => values.packages.includes(name));
  const banners = Object.keys(HOME_BANNERS).filter((name) => shown.includes(name));
  const weekTiles = Object.keys(WEEK_TILES).filter((name) => shown.includes(name));
  const takeover = wrappedHome ? "wrapped" : null;
  const managerParts = Object.keys(MANAGER_PARTS).filter((name) => shown.includes(name));
  const lines = SITE_LINES.filter((name) => open.includes(name));
  return [
    headerLine(slug),
    `import type { HomeBanner, HomeSections, HomeTakeover, HomeTool, ManagerPart, MenuLinks, SiteLines, WeekTile } from "@/lib/client-values";`,
    ...linked.map(
      (name) => `import { menuLink as ${name}MenuLink } from "@/app/_routes/${name}/menu";`,
    ),
    ...lines.map(
      (name) => `import { siteLine as ${name}SiteLine } from "@/app/_routes/${name}/menu";`,
    ),
    ...tools.map((name) => `import { HomeTool as ${name}HomeTool } from "${HOME_TOOLS[name]}";`),
    ...home.map(
      (name) => `import { homeSection as ${name}HomeSection } from "@/app/_routes/${name}/home";`,
    ),
    ...banners.map(
      (name) => `import { HomeBanner as ${name}HomeBanner } from "${HOME_BANNERS[name]}";`,
    ),
    ...weekTiles.map(
      (name) => `import { weekTile as ${name}WeekTile } from "${WEEK_TILES[name]}";`,
    ),
    ...(takeover
      ? [`import { HomeTakeover as ${takeover}HomeTakeover } from "${HOME_TAKEOVERS[takeover]}";`]
      : []),
    ...managerParts.map(
      (name) => `import { ManagerPart as ${name}ManagerPart } from "${MANAGER_PARTS[name]}";`,
    ),
    "",
    "/* The menu link of each package of the client. */",
    "export const menuLinks: MenuLinks = {",
    ...linked.map((name) => `  ${name}: ${name}MenuLink,`),
    "};",
    "",
    "/* The site line of each package of the client that shows in the Site answer. */",
    "export const siteLines: SiteLines = {",
    ...lines.map((name) => `  ${name}: ${name}SiteLine,`),
    "};",
    "",
    "/* The home tool of each package of the client that has one, in the order of the Tools chapter. */",
    `export const homeTools: HomeTool[] = [${tools.map((name) => `${name}HomeTool`).join(", ")}];`,
    "",
    "/* The home chapter of each package of the client, in the order of the home page. */",
    "export const homeSections: HomeSections = [",
    ...home.map((name) => `  ${name}HomeSection,`),
    "];",
    "",
    "/* The strip of each package of the client under the top band of the home page. */",
    `export const homeBanners: HomeBanner[] = [${banners.map((name) => `${name}HomeBanner`).join(", ")}];`,
    "",
    "/* The tile of each package of the client on each week page, after Standings. */",
    `export const weekTiles: WeekTile[] = [${weekTiles.map((name) => `${name}WeekTile`).join(", ")}];`,
    "",
    "/* The page that replaces the home page, such as the Wrapped home of a finished season. */",
    `export const homeTakeover: HomeTakeover | null = ${takeover ? `${takeover}HomeTakeover` : "null"};`,
    "",
    "/* The part of each package of the client on each manager page. */",
    `export const managerParts: ManagerPart[] = [${managerParts.map((name) => `${name}ManagerPart`).join(", ")}];`,
    "",
  ].join("\n");
}

function menuOf(values, wrappedHome) {
  const items = values.menu?.items ?? [
    { page: "home" },
    ...values.packages.filter((name) => !NO_PAGE.includes(name)).map((name) => ({ package: name })),
  ];
  const shown = (frontDoorOf(values) && values.menu?.front_door_items) || items;
  if (!wrappedHome) return { items: shown };
  return {
    items: shown.flatMap((item) => {
      if ("page" in item) return [{ ...item, note: WRAPPED_HOME_NOTE }];
      return WRAPPED_MENU.includes(item.package) ? [item] : [];
    }),
  };
}

function wrappedHomeOf(values, published, season) {
  return (
    values.packages.includes("wrapped") &&
    existsSync(join(published, String(season), "wrapped.json"))
  );
}

function frontDoorOf(values) {
  return values.front_door ?? false;
}

function lockOf(values, season) {
  const lock = values.seasons[String(season)].lock;
  return lock === undefined ? null : Date.parse(lock);
}

function clientValuesText(slug, values, brand, copy, now, season, wrappedHome) {
  const site = {
    slug,
    packages: values.packages,
    season,
    firstSeason: Math.min(...Object.keys(values.seasons).map(Number)),
    leagueId: values.seasons[String(season)].league_id ?? null,
    usageCode: values.usage_code ?? null,
    finder: values.values?.analyzer?.finder ?? false,
    simPage: simPageOf(values),
    lock: lockOf(values, season),
    tradesClosed: tradesClosed(lockOf(values, season), now),
    deadlineWeek: values.seasons[String(season)].deadline_week ?? false,
    frontDoor: frontDoorOf(values),
    menu: menuOf(values, wrappedHome),
    brand,
    copy: { siteName: copy.site_name, masthead: copy.masthead, tagline: copy.tagline },
  };
  return [
    headerLine(slug),
    `import type { ClientValues } from "@/lib/client-values";`,
    "",
    `export const clientValues: ClientValues = ${JSON.stringify(site, null, 2)};`,
    "",
  ].join("\n");
}

function copyPublished(published, publicDir) {
  mkdirSync(publicDir, { recursive: true });
  for (const name of readdirSync(publicDir)) {
    if (SEASON.test(name)) rmSync(join(publicDir, name), { recursive: true, force: true });
  }
  if (!existsSync(published)) return;
  for (const name of readdirSync(published)) {
    if (SEASON.test(name))
      cpSync(join(published, name), join(publicDir, name), { recursive: true });
  }
}

function copyAssets(root, slug, site) {
  const assets = join(root, "clients", slug, "assets");
  const target = join(site, BRAND_DIR);
  rmSync(target, { recursive: true, force: true });
  const logo = existsSync(assets)
    ? readdirSync(assets)
        .filter((name) => LOGO.test(name))
        .sort()[0]
    : undefined;
  if (logo === undefined) return null;
  mkdirSync(target, { recursive: true });
  cpSync(join(assets, logo), join(target, logo));
  return `/brand/${logo}`;
}

function wranglerText(slug) {
  const config = {
    name: slug,
    compatibility_date: "2026-11-01",
    assets: { directory: "./out", not_found_handling: "404-page" },
  };
  return `${headerLine(slug)}\n${JSON.stringify(config, null, 2)}\n`;
}

const ASK_REDIRECTS = ["/ask / 301", "/ask/ / 301"];

const SEASON_PAGES = {
  midseason: (season) => existsSync(join(season, "midseason.json")),
  sim: (season) => hasFile(season, (path) => /^week-\d{2}[\\/]sim\.json$/.test(path)),
};

function seasonRedirects(published, packages) {
  if (!existsSync(published)) return [];
  const seasons = readdirSync(published).filter((season) => SEASON.test(season));
  return Object.entries(SEASON_PAGES)
    .filter(([name]) => packages.includes(name))
    .flatMap(([name, hasPage]) =>
      seasons
        .filter((season) => hasPage(join(published, season)))
        .flatMap((season) => [
          `/${name}/${season} /${season}/${name}/ 301`,
          `/${name}/${season}/ /${season}/${name}/ 301`,
        ]),
    );
}

function writeFile(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

export function buildClient({
  slug,
  root = REPO_ROOT,
  site = join(root, "apps", "site"),
  now = Date.now(),
}) {
  const values = readClient(root, slug);
  const brand = readBrand(root, slug);
  const copy = readCopy(root, slug);
  const published = join(root, "clients", slug, "published");
  rmSync(join(site, ROUTE_GROUP), { recursive: true, force: true });
  rmSync(join(site, GENERATED_DIR), { recursive: true, force: true });
  const season = currentSeason(published, Object.keys(values.seasons).map(Number));
  const closed = closedPackages(values, season, now);
  const hidden = hiddenPackages(values);
  const shown = values.packages.filter((name) => !hidden.includes(name));
  for (const name of shown) {
    for (const route of (closed.includes(name) ? CLOSED_ROUTES[name] : ROUTES[name]) ?? []) {
      if (route.needs && !route.needs(published)) continue;
      writeFile(join(site, ROUTE_GROUP, route.path), routeText(slug, route));
    }
  }
  if (!frontDoorOf(values))
    writeFile(join(site, ROUTE_GROUP, ASK_ROUTE.path), routeText(slug, ASK_ROUTE));
  const wrappedHome = wrappedHomeOf(values, published, season);
  writeFile(
    join(site, GENERATED_DIR, "registry.ts"),
    registryText(slug, values, closed, hidden, wrappedHome),
  );
  const logo = copyAssets(root, slug, site);
  writeFile(
    join(site, GENERATED_DIR, "client-values.ts"),
    clientValuesText(
      slug,
      values,
      { sets: setsOf(brand), logo, league: brand.wrapped.league.trim() },
      copy,
      now,
      season,
      wrappedHome,
    ),
  );
  writeFile(
    join(site, GENERATED_DIR, "brand.css"),
    brandCss(brand, { source: `clients/${slug}/brand.toml` }),
  );
  copyPublished(published, join(site, "public"));
  const redirects = join(site, "public", "_redirects");
  const rules = [
    ...(frontDoorOf(values) ? ASK_REDIRECTS : []),
    ...seasonRedirects(published, shown),
  ];
  if (rules.length > 0) writeFile(redirects, `${rules.join("\n")}\n`);
  else rmSync(redirects, { force: true });
  writeFile(join(site, "wrangler.jsonc"), wranglerText(slug));
  return values;
}

function main() {
  const slug = process.env.CLIENT;
  if (!slug) {
    throw new ClientBuildError(
      "Set CLIENT to the slug of one folder under clients/. Example: CLIENT=cpc pnpm build",
    );
  }
  buildClient({
    slug,
    root: clientRoot(process.env),
    site: SITE_DIR,
    now: buildNow(process.env),
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    if (!(error instanceof ClientBuildError)) throw error;
    console.error(`client build failed: ${error.message}`);
    process.exit(1);
  }
}
