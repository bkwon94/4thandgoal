/**
 * Doctor: the read-only checks of a live instance. Each check reads a process, a port, a page, a file, or the source, and
 * changes nothing.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { get as httpGet } from "node:http";
import { join } from "node:path";
import { needInstance, pathsOf, ROOT } from "./instance.mjs";
import { CliError } from "./output.mjs";
import { groupOf, isAlive, isGroupAlive, listenerPids } from "./processes.mjs";
import { changedFiles, fingerprint, sourcePaths } from "./source.mjs";

const FETCH_MS = 3000;

const pass = (detail) => ({ ok: true, detail });
const fail = (detail) => ({ ok: false, detail });

/*
 * A GET by node:http, so the page origin and the CORS rules of a test window do not apply. The time limit covers the whole
 * answer, so a body that trickles in and never ends still fails.
 */
function get(url) {
  return new Promise((done) => {
    const fail = (error) => done({ status: 0, body: "", error: error.message });
    const request = httpGet(url, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => (body += chunk));
      response.on("end", () => done({ status: response.statusCode, body }));
      response.on("error", fail);
    });
    const limit = setTimeout(
      () => request.destroy(new Error(`no answer in ${FETCH_MS} ms`)),
      FETCH_MS,
    );
    request.on("close", () => clearTimeout(limit));
    request.on("error", fail);
  });
}

function portOwner(port, owns, who) {
  const pids = listenerPids(port);
  if (pids.length === 0) return fail(`no process listens on port ${port}`);
  return pids.some(owns)
    ? pass(`port ${port} belongs to the ${who}`)
    : fail(`port ${port} belongs to pid ${pids.join(", ")}, not to the ${who}`);
}

const SERVED_CODE = [".js", ".html", ".txt"];

function servedCodeFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && SERVED_CODE.some((end) => entry.name.endsWith(end)))
    .map((entry) => join(entry.parentPath, entry.name));
}

export const CHECKS = [
  {
    name: "site process",
    run: ({ site }) =>
      isAlive(site.pid) ? pass(`pid ${site.pid} is alive`) : fail(`pid ${site.pid} is not running`),
  },
  {
    name: "API process",
    run: ({ api }) =>
      isGroupAlive(api.pid)
        ? pass(`process group ${api.pid} is alive`)
        : fail(`process group ${api.pid} is not running`),
  },
  {
    name: "site port",
    run: ({ site }) => portOwner(site.port, (pid) => pid === site.pid, `site pid ${site.pid}`),
  },
  {
    name: "API port",
    run: ({ api }) =>
      portOwner(api.port, (pid) => groupOf(pid) === api.pid, `API group ${api.pid}`),
  },
  {
    name: "site page",
    run: async ({ site, league }) => {
      const { status, body, error } = await get(`${site.url}/`);
      if (status !== 200) return fail(`GET ${site.url}/ gave ${error ?? status}`);
      return body.includes(league)
        ? pass(`GET ${site.url}/ gave 200 and names "${league}"`)
        : fail(`GET ${site.url}/ does not name "${league}"`);
    },
  },
  {
    name: "API health",
    run: async ({ api }) => {
      const { status, error } = await get(`${api.url}/health`);
      return status === 200
        ? pass(`GET ${api.url}/health gave 200`)
        : fail(`GET ${api.url}/health gave ${error ?? status}`);
    },
  },
  {
    name: "API URL in the served code",
    run: ({ api }, { home }) => {
      const files = servedCodeFiles(pathsOf(home).out);
      const holders = files.filter((file) => readFileSync(file, "utf8").includes(api.url));
      return holders.length > 0
        ? pass(`${holders.length} of ${files.length} scripts and pages hold ${api.url}`)
        : fail(`no script or page of ${pathsOf(home).out} holds ${api.url}`);
    },
  },
  {
    name: "source of the build",
    run: ({ client }, { home, root, paths }) => {
      const file = pathsOf(home).source;
      if (!existsSync(file)) return fail(`${file} is missing`);
      const changed = changedFiles(
        JSON.parse(readFileSync(file, "utf8")),
        fingerprint(root, paths ?? sourcePaths(client)),
      );
      if (changed.length === 0) return pass("each file matches the source at launch");
      const shown = changed.slice(0, 5).join(", ");
      return fail(
        `${changed.length} changed since the launch: ${shown}${changed.length > 5 ? ", ..." : ""}`,
      );
    },
  },
];

export async function doctorCommand(_, { home, write }) {
  const instance = needInstance(home);
  const results = await runChecks(instance, { home, root: ROOT });
  for (const { line } of results) write(line);
  const failed = results.filter((result) => !result.ok).length;
  if (failed > 0)
    throw new CliError(
      1,
      `${failed} of ${results.length} checks fail for the instance of ${instance.client}`,
      {
        next: "bin/verify cleanup, then bin/verify launch",
      },
    );
  write(
    `ok: ${results.length} of ${results.length} checks pass for ${instance.client} at ${instance.site.url}`,
  );
  return 0;
}

/* Runs each check, and gives one line per check that starts with ok or fail and the name of the check. */
export async function runChecks(instance, context) {
  const results = [];
  for (const { name, run } of CHECKS) {
    const { ok, detail } = await Promise.resolve()
      .then(() => run(instance, context))
      .catch((error) => fail(error.message.split("\n")[0]));
    results.push({ name, ok, line: `${ok ? "ok" : "fail"} ${name}: ${detail}` });
  }
  return results;
}
