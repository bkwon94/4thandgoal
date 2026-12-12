/**
 * The Bombadil part of a property run: Bombadil explores one site with properties/spec.ts in the Chromium of Playwright,
 * and the trace gives the count of states and each violation. Playwright loads this file for the rules spec of the property
 * run, so it imports no module of the CLI that reads its own URL.
 */
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";

/* Bombadil exits 0 at the time limit with no violation, and 2 with a violation. */
const BOMBADIL_DONE = [0, 2];

const bombadilOf = (site) => join(site, "node_modules", ".bin", "bombadil");

export const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function runBombadil(bombadil, args, env, logFile) {
  return new Promise((done, failed) => {
    const log = createWriteStream(logFile, { flags: "a" });
    const child = spawn(bombadil, args, { env, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    child.on("error", failed);
    child.on("close", (code, signal) => log.end(() => done(code ?? `signal ${signal}`)));
  });
}

/* The count of states of a trace, and each property that it violates at each URL, once. */
async function readTrace(bombadil, trace) {
  const child = spawn(bombadil, ["trace", "--json", trace], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  let states = 0;
  const violations = new Map();
  for await (const line of createInterface({ input: child.stdout })) {
    if (!line.trim()) continue;
    const { metadata } = JSON.parse(line);
    // The last entry of a trace can be an action that the time limit cut, with no state.
    if (!metadata) continue;
    states += 1;
    for (const { name } of metadata.violations ?? []) {
      const url = metadata.state.url;
      violations.set(`${name} ${url}`, { property: name, url });
    }
  }
  const code = await new Promise((done) => child.on("close", done));
  if (code !== 0) throw new Error(`bombadil trace exited ${code} on ${trace}`);
  return { states, violations: [...violations.values()] };
}

/**
 * Lets Bombadil explore the site at url with the spec, properties/spec.ts of the site app folder by default, in the Chromium of Playwright. It
 * writes run.log and run.trace into out, and logs one violation: line per property and URL, then the line "Property run: N states, V violations".
 */
export async function exploreSite({
  site,
  spec = join(site, "properties", "spec.ts"),
  url,
  out,
  time,
  width,
  height,
  exitOnViolation = false,
  log,
}) {
  mkdirSync(out, { recursive: true });
  const trace = join(out, "run.trace");
  const args = [
    "browser",
    "test",
    url,
    spec,
    "--headless",
    "--time-limit",
    time,
    "--width",
    String(width),
    "--height",
    String(height),
    "--output-path",
    trace,
    "--output-path-overwrite",
    ...(exitOnViolation ? ["--exit-on-violation"] : []),
    // Chromium on a Linux runner can have no user namespace for its sandbox.
    ...(process.platform === "linux" ? ["--no-sandbox"] : []),
  ];
  const { chromium } = await import("@playwright/test");
  const env = { ...process.env, CHROME: chromium.executablePath() };
  const bombadil = bombadilOf(site);
  const code = await runBombadil(bombadil, args, env, join(out, "run.log"));
  if (!BOMBADIL_DONE.includes(code) || !existsSync(trace))
    throw new Error(`bombadil exited ${code} with no result. See ${join(out, "run.log")}.`);
  const { states, violations } = await readTrace(bombadil, trace);
  for (const { property, url: at } of violations) log(`violation: ${property} at ${at}`);
  log(`Property run: ${plural(states, "state")}, ${plural(violations.length, "violation")}`);
  return { code: violations.length > 0 ? 1 : 0, states, violations };
}
