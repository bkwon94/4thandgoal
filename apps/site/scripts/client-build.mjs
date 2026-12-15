/**
 * The client build: it reads clients/$CLIENT/client.toml, brand.toml, and copy.toml, checks them, and writes the routes,
 * the registry, the client values, the brand CSS, and the wrangler config of the Worker. It copies only that client's
 * published data and assets into public/.
 * The prebuild step runs it, and the fast check runs it for cpc.
 */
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

/* The repo root, two folders above the site app. */
export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
/* The site app that the script writes into. A build for another root still writes the generated files here. */
const SITE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");

/* The root that holds clients/ and the exported schemas: the repo, or the root that CLIENT_ROOT names. A test client
   then builds from a temp folder, and no test folder goes under clients/. */
export function clientRoot(env) {
  return env.CLIENT_ROOT ?? REPO_ROOT;
}
/* The clock of the build, in ms since the epoch: the real time, or the time that the env value BUILD_NOW names. BUILD_NOW is a
   test input, never a mock mode. A test build sets it to a time before the Lock, so the page that the test opens does
   not change with the day. Only the CLI entry reads it. */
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
/* The JSON Schema of the kernel keys, which the league package exports from its pydantic model. "make schema" in
   packages/league/python rewrites it. */
export const SCHEMA_FILE = join(
  "packages",
  "league",
  "python",
  "src",
  "league",
  "client.schema.json",
);

/* The JSON Schema of the package values of the package `name`, which the package exports from its pydantic model.
   "make schema" in packages/<name>/python rewrites it. */
export function valuesSchemaFile(name) {
  return join("packages", name, "python", "src", name, "values.schema.json");
}

/* A client that the build cannot build. The message names the file and the bad value, with no stack. */
export class ClientBuildError extends Error {}

/* One plain line per broken rule: the key path under `prefix` and the reason, with no ajv text. The pipeline check
   words its lines the same way. */
function ruleLine(error, prefix = []) {
  const where = [...prefix, ...error.instancePath.split("/").filter(Boolean)];
  if (error.keyword === "additionalProperties") {
    return `- ${[...where, error.params.additionalProperty].join(".")}: is not a known key`;
  }
  if (error.keyword === "required")
    return `- ${[...where, error.params.missingProperty].join(".")}: is required`;
  return `- ${where.join(".") || "the file"}: ${error.message}`;
}

/* The checked values of the TOML file `name` of the client `slug`. The JSON Schema checks each key and value, and an
   unknown key fails, so a typo never passes as a default. */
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

/* One plain line per rule of `schema` that `values` breaks, each key path under `prefix`. */
function schemaLines(schema, values, prefix = []) {
  const check = new Ajv({ allErrors: true }).compile(schema);
  if (check(values)) return [];
  // An anyOf branch that fails adds a line for each branch, so the check keeps each line once.
  return [...new Set(check.errors.map((error) => ruleLine(error, prefix)))];
}

/* The keys of a season table that a [values.<package>] table may not hold. The check names the season table for each. */
const SEASON_KEYS = ["lock", "deadline_week"];

/* One plain line per broken rule of the [values.<package>] tables. A table names league or a package of the list, and
   the schema of its package checks it, as the model of each package does in the pipeline. A key of the season table
   gets a line that names the table of the current season `season`. */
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

/* The checked values of clients/<slug>/client.toml: the kernel keys with the schema of league, and each
   [values.<package>] table with the schema of its package. */
export function readClient(root, slug) {
  const file = join(root, "clients", slug, "client.toml");
  const values = readChecked(
    root,
    slug,
    "client.toml",
    JSON.parse(readFileSync(join(root, SCHEMA_FILE), "utf8")),
  );
  // A JSON Schema cannot tie a menu item to the package list, so this rule is code, as in the pydantic model.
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

/* The checked values of clients/<slug>/brand.toml, with the schema of the design package. */
export function readBrand(root, slug) {
  return readChecked(root, slug, "brand.toml", BRAND_SCHEMA);
}

/* The checked values of clients/<slug>/copy.toml: the site name, the masthead text, and the tagline. */
export function readCopy(root, slug) {
  return readChecked(root, slug, "copy.toml", COPY_SCHEMA);
}

/* The folders that the build owns. It empties each one first, so a route of the last client never stays behind. */
const ROUTE_GROUP = join("src", "app", "(client)");
const GENERATED_DIR = join("src", "generated");
/* The logo of the client, copied from its assets/. The site serves it at /brand/. */
const BRAND_DIR = join("public", "brand");

/* The logo of a client is the one file named logo in its assets/. A client with none shows its site name as text. */
const LOGO = /^logo\.(png|svg|webp|jpg)$/;

/* A season folder name, such as 2026. */
const SEASON = /^\d{4}$/;

/* Any file under `dir` that matches `test`. A missing folder holds none. */
function hasFile(dir, test) {
  if (!existsSync(dir)) return false;
  return readdirSync(dir, { recursive: true }).some((path) => test(String(path)));
}

/* A week the site serves: its page file in a week folder of a published season. */
const PUBLISHED_WEEK = /^week-\d{2}[\\/]page\.json$/;

/* The current season of the client: the newest of `seasons` with a published week under `published`, else the newest
   of `seasons`. GLOSSARY.md, "Current season" (ADR 0045). */
export function currentSeason(published, seasons) {
  const withWeek = seasons.filter((season) =>
    hasFile(join(published, String(season)), (path) => PUBLISHED_WEEK.test(path)),
  );
  return Math.max(...(withWeek.length > 0 ? withWeek : seasons));
}

/* The route files of each package. A route file re-exports its page from src/app/_routes/, which Next does not route.
   A static export fails on a dynamic route with no params, so a dynamic route needs the published file that gives its
   params. `dynamicParams` stays a literal in the route file, because Next reads the segment config with no import. */
const ROUTES = {
  week: [
    {
      path: "[season]/[week]/page.tsx",
      source: "@/app/_routes/week/page",
      exports: ["default", "generateStaticParams", "generateMetadata"],
      dynamic: true,
      needs: (published) => hasFile(published, (path) => path.endsWith("page.json")),
    },
    // The season page of each season with a published week, with a link to each page of that season.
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
  // The sim page reads the newest week sim file, week-NN/sim.json. The season file of the midseason replay gives no route.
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

/* The route of a package after Trades closed, in place of its route in ROUTES. The closed page reads no query, so each
   old link of the analyzer gives the same page. */
const CLOSED_ROUTES = {
  analyzer: [
    {
      path: "analyze/page.tsx",
      source: "@/app/_routes/analyzer/closed-page",
      exports: ["default", "metadata"],
    },
  ],
};

/* The packages that Trades closed takes out of the menu, the home tools, and the Site answer. The analyzer code stays
   in the repo, so a build with a later Lock has the analyzer again. */
function closedPackages(values, season, now) {
  return tradesClosed(lockOf(values, season), now) ? ["analyzer"] : [];
}

/* The flag page of [values.sim]: The Race at /<season>/sim/. With none, the page is on. */
function simPageOf(values) {
  return values.values?.sim?.page ?? true;
}

/* The packages whose page the client hides: no route, no menu link, no home banner, no week tile, and no redirect. The
   pipeline still writes their files, and the Site answer keeps the sim section of the midseason report. */
function hiddenPackages(values) {
  return simPageOf(values) ? [] : ["sim"];
}

/* The home tool of each package that has one: a row of the Tools chapter of the home page, in the order of the chapter.
   The registry imports it only for a package of the list, so the home page of a client that omits the package holds
   none of its code. The order is fixed here and not by the package list, so the order of client.toml never moves a row. */
const HOME_TOOLS = {
  analyzer: "@/app/_routes/analyzer/home",
  managers: "@/app/_routes/managers/home",
};

/* The hidden route of the front door while the flag front_door of client.toml is off: / stays the home page, and the
   commissioner tests the front door on the live site at /ask/. No menu item and no link reach it, and its page has
   noindex. With the flag on, the front door is at /, so the build writes no /ask/ route. */
const ASK_ROUTE = {
  path: "ask/page.tsx",
  source: "@/app/_routes/ask/page",
  exports: ["default", "metadata"],
};

/* The strip that a package puts under the top band of the home page, or the sheet that a package opens on the home
   page, such as the Announcement of the season sim. The registry imports it only for a package of the list, so the
   home page of a client that omits the package holds none. */
const HOME_BANNERS = {
  sim: "@/app/_routes/sim/home-banner",
};

/* The tile that a package puts on each week page after Standings, such as the Sim tile. The registry imports it only
   for a package of the list, so the week page of a client that omits the package holds none of its code. */
const WEEK_TILES = { sim: "@/app/_routes/sim/week-tile" };

/* A season file of any season, such as 2026/managers.json. Each season with the file builds its season routes. */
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

/* The packages that give the home page its parts. Each one has src/app/_routes/<package>/home.tsx, and each part
   names its own place on the page. The order is fixed here and not by the package list, so the order of client.toml
   never moves a part. */
const HOME_SECTIONS = ["midseason", "rankings", "week"];

/* The packages whose menu file gives a site line, the blurb and the Tool mark of its page in the Site answer. The
   other packages show no page there. */
const SITE_LINES = ["week", "rankings", "managers", "analyzer", "midseason", "sim"];

/* The registry of import lines. Only a package of the list gets an import line, so an omitted package is absent from
   the bundle. The map and the list have an explicit type, so a client with no package still type-checks. */
function registryText(slug, values, closed = [], hidden = []) {
  const open = values.packages.filter((name) => !closed.includes(name));
  const linked = open.filter((name) => !hidden.includes(name));
  const shown = values.packages.filter((name) => !hidden.includes(name));
  const tools = Object.keys(HOME_TOOLS).filter((name) => open.includes(name));
  const home = HOME_SECTIONS.filter((name) => values.packages.includes(name));
  const banners = Object.keys(HOME_BANNERS).filter((name) => shown.includes(name));
  const weekTiles = Object.keys(WEEK_TILES).filter((name) => shown.includes(name));
  const lines = SITE_LINES.filter((name) => open.includes(name));
  return [
    headerLine(slug),
    `import type { HomeBanner, HomeSections, HomeTool, MenuLinks, SiteLines, WeekTile } from "@/lib/client-values";`,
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
  ].join("\n");
}

/* The menu of the client. The look owns the navigation, so the menu holds only its items (ADR 0024). With no items, the
   menu takes the home page, then the package list in its order, because Brian chose Home as the first item of a default menu.
   With the front door on, the menu takes front_door_items when [menu] gives them. */
function menuOf(values) {
  const items = values.menu?.items ?? [
    { page: "home" },
    ...values.packages.map((name) => ({ package: name })),
  ];
  return { items: (frontDoorOf(values) && values.menu?.front_door_items) || items };
}

/* The flag front_door of client.toml. With none, the front door is off. */
function frontDoorOf(values) {
  return values.front_door ?? false;
}

/* The Lock of the season table of `season` in ms since the epoch, or null when the season has none. */
function lockOf(values, season) {
  const lock = values.seasons[String(season)].lock;
  return lock === undefined ? null : Date.parse(lock);
}

/* The values of the client that the site reads. The site season is the current season of the client. */
function clientValuesText(slug, values, brand, copy, now, season) {
  const site = {
    slug,
    packages: values.packages,
    season,
    firstSeason: Math.min(...Object.keys(values.seasons).map(Number)),
    // The Sleeper league of the current season. The Live names read its rosters and users in the browser.
    leagueId: values.seasons[String(season)].league_id ?? null,
    usageCode: values.usage_code ?? null,
    finder: values.values?.analyzer?.finder ?? false,
    simPage: simPageOf(values),
    // The Lock as ms since the epoch, so the site compares it with Date.now(). The schema asks for a UTC offset.
    lock: lockOf(values, season),
    // Trades closed is decided here, at build time, so the site needs no second code path in the browser.
    tradesClosed: tradesClosed(lockOf(values, season), now),
    deadlineWeek: values.seasons[String(season)].deadline_week ?? false,
    frontDoor: frontDoorOf(values),
    menu: menuOf(values),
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

/* Copy the season folders of the client into public/. Each season folder of an earlier build goes first, so the
   export never holds the data of another client. The shared images of public/ stay. */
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

/* Copy the logo from the assets/ of the client into public/brand/. The folder of an earlier build goes first, so the
   export never holds the logo of another client. Returns the src of the logo, or null with no logo. */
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

/* The wrangler config of the Worker of the client `slug`. The Worker name is the slug. It serves the static export in
   out/ with no Worker script, and the 404.html of the export answers each unknown path. The config declares no route:
   Brian adds the Custom Domain <slug>.4thandgoal.app in the Cloudflare dashboard. */
function wranglerText(slug) {
  const config = {
    name: slug,
    // A fixed date keeps the runtime of the Worker the same from deploy to deploy.
    compatibility_date: "2026-11-01",
    assets: { directory: "./out", not_found_handling: "404-page" },
  };
  return `${headerLine(slug)}\n${JSON.stringify(config, null, 2)}\n`;
}

/* The rule file of the Cloudflare Worker static assets. Next.js copies public/ into out/, and the Worker reads
   out/_redirects. With the front door on, the old address /ask/ sends the visitor to /. With the flag off, the hidden
   /ask/ page must serve, so the file has no /ask/ rule. */
const ASK_REDIRECTS = ["/ask / 301", "/ask/ / 301"];

/* The seasons with a page of the report and of The Race. The old URL /<feature>/<season>/ of each one sends the
   visitor to /<season>/<feature>/, so a link that a manager shared before still opens the page. */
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

/* Build the client `slug`: check its client.toml, then write the generated files of the site app `site`. */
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
    for (const route of closed.includes(name) ? CLOSED_ROUTES[name] : ROUTES[name]) {
      if (route.needs && !route.needs(published)) continue;
      writeFile(join(site, ROUTE_GROUP, route.path), routeText(slug, route));
    }
  }
  if (!frontDoorOf(values))
    writeFile(join(site, ROUTE_GROUP, ASK_ROUTE.path), routeText(slug, ASK_ROUTE));
  writeFile(join(site, GENERATED_DIR, "registry.ts"), registryText(slug, values, closed, hidden));
  const logo = copyAssets(root, slug, site);
  writeFile(
    join(site, GENERATED_DIR, "client-values.ts"),
    clientValuesText(slug, values, { sets: setsOf(brand), logo }, copy, now, season),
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
