/**
 * The instance folder of the CLI verify, .verify/ at the root of the checkout. It holds instance.json, the browser session
 * file, the copy of the export that the site serves, the fingerprint of the source, and the logs. VERIFY_HOME moves it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CliError } from "./output.mjs";

export const ROOT = fileURLToPath(new URL("../../../../", import.meta.url)).replace(/\/$/, "");
export const SITE = join(ROOT, "apps", "site");

export const homeOf = (env = process.env) =>
  env.VERIFY_HOME ? resolve(env.VERIFY_HOME) : join(ROOT, ".verify");

export const pathsOf = (home) => ({
  instance: join(home, "instance.json"),
  session: join(home, "browser.json"),
  sessionError: join(home, "browser.error"),
  out: join(home, "out"),
  source: join(home, "source.json"),
  launchLog: join(home, "launch.log"),
  siteLog: join(home, "site.log"),
  browserLog: join(home, "browser.log"),
});

/* The shape of instance.json: the client, its league name, and the url, port, and pid of the site and of the API. */
const SERVER_KEYS = ["url", "port", "pid"];

/* The problems of a value read from instance.json. An empty list is a valid instance. */
export function instanceProblems(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return ["it is not an object"];
  const problems = [];
  for (const key of ["client", "league", "launchedAt"])
    if (typeof value[key] !== "string" || value[key] === "")
      problems.push(`"${key}" is not a text`);
  for (const server of ["site", "api"]) {
    const part = value[server];
    if (typeof part !== "object" || part === null) {
      problems.push(`"${server}" is not an object`);
      continue;
    }
    if (typeof part.url !== "string" || !part.url.startsWith("http://"))
      problems.push(`"${server}.url" is not a URL`);
    for (const key of SERVER_KEYS.slice(1))
      if (!Number.isInteger(part[key]) || part[key] <= 0)
        problems.push(`"${server}.${key}" is not a number`);
  }
  return problems;
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

/* The live instance, or null when the folder has none. A broken file stops the command. */
export function readInstance(home) {
  const file = pathsOf(home).instance;
  if (!existsSync(file)) return null;
  const value = readJson(file);
  const problems = value === undefined ? ["it is not JSON"] : instanceProblems(value);
  if (problems.length > 0)
    throw new CliError(2, `${file} is not a valid instance: ${problems.join(", ")}`, {
      next: "bin/verify cleanup",
    });
  return value;
}

/* The instance, or a stop that names the launch. */
export function needInstance(home) {
  const instance = readInstance(home);
  if (!instance) throw new CliError(2, "no instance is live", { next: "bin/verify launch" });
  return instance;
}

export function writeInstance(home, instance) {
  const problems = instanceProblems(instance);
  if (problems.length > 0) throw new Error(`not a valid instance: ${problems.join(", ")}`);
  mkdirSync(home, { recursive: true });
  writeFileSync(pathsOf(home).instance, `${JSON.stringify(instance, null, 2)}\n`);
}

/* The browser session: the pid and the port of its process, the pid of its browser, and its size. Null with no session. */
export function readSession(home) {
  const file = pathsOf(home).session;
  return existsSync(file) ? (readJson(file) ?? null) : null;
}

export function writeSession(home, session) {
  writeFileSync(pathsOf(home).session, `${JSON.stringify(session, null, 2)}\n`);
}
