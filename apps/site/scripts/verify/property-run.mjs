/**
 * The command property-run: Bombadil explores the built site of one client with random actions for a time limit, and
 * checks each property of properties/spec.ts in each state. The command launches its own instance in a temp folder, with
 * no model key in the env of its API, and stops it at the end. It never uses the live instance, because that API can
 * hold the keys (ADR 0044).
 */
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { cleanupCommand } from "./cleanup.mjs";
import { exploreSite, plural } from "./explore.mjs";
import { readInstance, SITE } from "./instance.mjs";
import { launchCommand } from "./launch.mjs";
import { CliError, shownPath } from "./output.mjs";

export const MODEL_KEYS = ["ANTHROPIC_API_KEY", "TYPESAFE_API_KEY"];

function pixels(flags, name, fallback) {
  const value = flags[name] ?? String(fallback);
  if (!/^[1-9]\d*$/.test(value))
    throw new CliError(2, `--${name} takes a whole count of pixels, not "${value}"`);
  return Number(value);
}

/* The options of one property run, with the defaults: 3m, cpc, /, 1024, 768, and no grade. */
export function propertyOptions(flags) {
  const time = flags.time ?? "3m";
  if (!/^[1-9]\d*[smhd]$/.test(time))
    throw new CliError(2, `--time takes a count with s, m, h, or d, such as 3m, not "${time}"`);
  const start = flags.start ?? "/";
  if (!start.startsWith("/"))
    throw new CliError(2, `--start takes a route that starts with /, not "${start}"`);
  return {
    time,
    client: flags.client ?? "cpc",
    start,
    width: pixels(flags, "width", 1024),
    height: pixels(flags, "height", 768),
    buildNow: flags["build-now"] ?? null,
    grade: flags.grade === true,
  };
}

const REEXPORTED = /^export \{([^}]*)\} from "[^"]*\/properties";/gm;
const PROPERTY = /^export const (\w+) = always\(/gm;

/* The name of each property that the spec exports, in the order of the file. */
export function propertyNames(spec = join(SITE, "properties", "spec.ts")) {
  const source = readFileSync(spec, "utf8");
  const reexported = [...source.matchAll(REEXPORTED)].flatMap(([, names]) =>
    names
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean),
  );
  return [...reexported, ...[...source.matchAll(PROPERTY)].map(([, name]) => name)];
}

/* Removes each model key from the env, so the API of the run cannot call a model. */
export function withoutModelKeys(env) {
  for (const key of MODEL_KEYS) delete env[key];
  return env;
}

async function stopOwn(own, write) {
  try {
    await cleanupCommand({}, { home: own, write });
  } catch (error) {
    write(`fail: ${error.message}`);
  }
  rmSync(own, { recursive: true, force: true });
}

export async function propertyRunCommand({ flags }, { cwd, write }) {
  const options = propertyOptions(flags);
  const out = resolve(cwd, flags.out);
  mkdirSync(out, { recursive: true });
  const runLog = join(out, "run.log");
  writeFileSync(runLog, "");
  const log = (line) => {
    appendFileSync(runLog, `${line}\n`);
    write(line);
  };
  withoutModelKeys(process.env);
  if (MODEL_KEYS.some((key) => key in process.env))
    throw new CliError(1, "the env of the run still holds a model key");
  log("property-run: the API of the run has no model key");
  log(`properties: ${propertyNames().join(", ")}`);
  if (options.buildNow) process.env.BUILD_NOW = options.buildNow;
  const own = mkdtempSync(join(tmpdir(), "verify-property-"));
  const stop = async () => {
    await stopOwn(own, log);
    process.exit(130);
  };
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, stop);
  let result;
  try {
    await launchCommand({ flags: { client: options.client } }, { home: own, write: log });
    const instance = readInstance(own);
    result = await exploreSite({
      ...options,
      site: SITE,
      spec: join(SITE, "properties", options.grade ? "grade.ts" : "spec.ts"),
      url: `${instance.site.url}${options.start}`,
      out,
      log,
    });
  } finally {
    for (const signal of ["SIGINT", "SIGTERM"]) process.off(signal, stop);
    if (existsSync(join(own, "api.log"))) copyFileSync(join(own, "api.log"), join(out, "api.log"));
    await stopOwn(own, log);
  }
  const shown = shownPath(flags.out, "run.log");
  const counts = `${plural(result.states, "state")}, ${plural(result.violations.length, "violation")}`;
  if (result.code !== 0) {
    log(`fail: the property run of ${options.client} found ${counts}. See ${shown}.`);
    return 1;
  }
  log(`ok: the property run of ${options.client} is clean: ${counts}. See ${shown}.`);
  return 0;
}
