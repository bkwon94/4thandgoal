import { spawnSync } from "node:child_process";
import {
  constants,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "smol-toml";
import { REPO_ROOT, SCHEMA_FILE, valuesSchemaFile } from "./client-build.mjs";
import { buildTypesEnv } from "./client-steps.mjs";

const SLUG = "cpc";

const FIXTURES = {
  "midseason.json": join(REPO_ROOT, "packages", "midseason", "site", "fixtures", "midseason.json"),
  "sim.json": join(REPO_ROOT, "packages", "sim", "site", "fixtures", "sim.json"),
};

const REPORT_PACKAGES = ["midseason", "sim"];

export function tempClientRoot(slug, prefix) {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const schemas = readdirSync(join(REPO_ROOT, "packages"))
    .map(valuesSchemaFile)
    .filter((path) => existsSync(join(REPO_ROOT, path)));
  for (const path of [SCHEMA_FILE, ...schemas]) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    cpSync(join(REPO_ROOT, path), join(root, path));
  }
  cpSync(join(REPO_ROOT, "clients", slug), join(root, "clients", slug), {
    recursive: true,
    mode: constants.COPYFILE_FICLONE,
  });
  return root;
}

export function fixtureRoot(slug = SLUG) {
  const root = tempClientRoot(slug, "midseason-fixture-");
  const client = join(root, "clients", slug);
  const toml = join(client, "client.toml");
  const values = parse(readFileSync(toml, "utf8"));
  values.packages = [
    ...values.packages,
    ...REPORT_PACKAGES.filter((name) => !values.packages.includes(name)),
  ];
  writeFileSync(toml, stringify(values));
  const season = String(JSON.parse(readFileSync(FIXTURES["midseason.json"], "utf8")).season);
  mkdirSync(join(client, "published", season), { recursive: true });
  for (const [name, file] of Object.entries(FIXTURES))
    cpSync(file, join(client, "published", season, name));
  return root;
}

const STEPS = [["build"], ["check:export"], ["check:floor", "-g", "midseason"]];

function runSteps(env, season) {
  for (const [script, ...args] of STEPS) {
    console.log(`==> site ${script}: the midseason fixture of ${SLUG}`);
    const run = spawnSync("pnpm", [script, ...args], { stdio: "inherit", env });
    if (run.status !== 0) {
      console.error(`The site ${script} of the midseason fixture failed.`);
      return run.status ?? 1;
    }
    if (script === "build" && !existsSync(join("out", season, "midseason", "index.html"))) {
      console.error("The build of the midseason fixture has no report page.");
      return 1;
    }
  }
  return 0;
}

function main() {
  const root = fixtureRoot();
  const season = String(JSON.parse(readFileSync(FIXTURES["midseason.json"], "utf8")).season);
  const env = { ...process.env, ...buildTypesEnv(process.env), CLIENT: SLUG, CLIENT_ROOT: root };
  const status = runSteps(env, season);
  rmSync(root, { recursive: true, force: true });
  process.exit(status);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
