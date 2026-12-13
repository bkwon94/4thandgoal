/**
 * The command launch: it builds one client against its own local API, copies the export into the instance folder, and
 * starts a site server on it. The site server and the API stay alive after the command ends. One checkout has one instance.
 */
import { execFile, spawn } from "node:child_process";
import {
  appendFileSync,
  closeSync,
  cpSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { get } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "smol-toml";
import { pathsOf, readInstance, ROOT, SITE, writeInstance } from "./instance.mjs";
import { CliError, nearest } from "./output.mjs";
import { isAlive, pause, stopProcess } from "./processes.mjs";
import { seasonRoot } from "./season-state.mjs";
import { fingerprint, sourcePaths } from "./source.mjs";

const SITE_SERVER = fileURLToPath(new URL("./site-server.mjs", import.meta.url));
const SITE_START_MS = 10_000;

function clientsOf() {
  const dir = join(ROOT, "clients");
  return readdirSync(dir).filter((name) => existsSync(join(dir, name, "client.toml")));
}

function leagueOf(client) {
  return parse(readFileSync(join(ROOT, "clients", client, "copy.toml"), "utf8")).site_name;
}

function build(env, logFile) {
  return new Promise((done, failed) => {
    execFile(
      "pnpm",
      ["build"],
      { cwd: SITE, env, maxBuffer: 256 * 1024 * 1024 },
      (error, stdout, stderr) => {
        writeFileSync(logFile, `${stdout}${stderr}`);
        if (!error) return done();
        const tail = `${stdout}${stderr}`.trim().split("\n").slice(-20).join("\n");
        failed(new Error(`the build failed. The last lines of ${logFile}:\n${tail}`));
      },
    );
  });
}

function answers(url) {
  return new Promise((done) => {
    const request = get(url, (response) => {
      response.resume();
      done(true);
    });
    request.on("error", () => done(false));
  });
}

async function startSite(dir, port, logFile) {
  const fd = openSync(logFile, "w");
  const child = spawn(process.execPath, [...process.execArgv, SITE_SERVER, dir, String(port)], {
    detached: true,
    stdio: ["ignore", fd, fd],
  });
  closeSync(fd);
  child.unref();
  const url = `http://127.0.0.1:${port}`;
  for (const start = Date.now(); Date.now() - start < SITE_START_MS; await pause(100)) {
    if (!isAlive(child.pid)) throw new Error(`the site server exited. See ${logFile}.`);
    if (await answers(`${url}/`)) return { url, port, pid: child.pid };
  }
  await stopProcess(child.pid);
  throw new Error(`the site server gave no answer on ${url} in ${SITE_START_MS} ms`);
}

/*
 * startApi of e2e/local-api.ts stops the API when its caller exits. An instance outlives the launch, so the launch drops
 * each exit listener that the start added.
 */
function keepAfterExit(before) {
  for (const listener of process.listeners("exit"))
    if (!before.includes(listener)) process.off("exit", listener);
}

export async function launchCommand({ flags }, { home, write }) {
  const client = flags.client ?? "cpc";
  const live = readInstance(home);
  if (live)
    throw new CliError(
      2,
      `an instance of ${live.client} is live at ${live.site.url}, and one checkout has one instance`,
      {
        next: "bin/verify cleanup",
      },
    );
  const clients = clientsOf();
  if (!clients.includes(client)) {
    const near = nearest(client, clients);
    throw new CliError(2, `unknown client "${client}". The nearest client is "${near}".`, {
      next: `bin/verify launch --client ${near}`,
    });
  }
  const paths = pathsOf(home);
  mkdirSync(home, { recursive: true });
  writeFileSync(paths.launchLog, "");
  const log = (line) => {
    appendFileSync(paths.launchLog, `${line}\n`);
    write(line);
  };
  writeFileSync(paths.source, JSON.stringify(fingerprint(ROOT, sourcePaths(client))));
  const state = flags["season-state"];
  const season = state ? { state, root: seasonRoot(state, client) } : undefined;
  if (season) log(`season state ${state}: ${season.root}`);
  const dropRoot = () => season && rmSync(season.root, { recursive: true, force: true });
  process.chdir(SITE);
  const { freePort, startApi } = await import("../../e2e/local-api.ts");
  const { buildEnv } = await import("../../e2e/evidence.ts");
  const { tradesClosedOf } = await import("../../e2e/smoke.ts");
  const sitePort = await freePort();
  let apiPort = await freePort();
  while (apiPort === sitePort) apiPort = await freePort();
  const origin = `http://127.0.0.1:${sitePort}`;
  const apiUrl = `http://127.0.0.1:${apiPort}`;
  log(`launch ${client}: site ${origin}, API ${apiUrl}`);
  const listeners = process.listeners("exit");
  const start = Date.now();
  const [api, built] = await Promise.allSettled([
    startApi({ origin, out: home, port: apiPort, repo: season?.root }),
    build(
      season ? { ...buildEnv(client, apiUrl), CLIENT_ROOT: season.root } : buildEnv(client, apiUrl),
      join(home, "build.log"),
    ).then(() => log(`build ${client}: ${((Date.now() - start) / 1000).toFixed(1)} s`)),
  ]);
  keepAfterExit(listeners);
  const stopApi = () => (api.status === "fulfilled" ? api.value.stop() : undefined);
  if (api.status === "rejected" || built.status === "rejected") {
    await stopApi();
    dropRoot();
    throw new CliError(1, (api.reason ?? built.reason).message);
  }
  const tradesClosed = tradesClosedOf(join(SITE, "src", "generated", "client-values.ts"));
  log(`build ${client}: Trades ${tradesClosed ? "closed" : "open"}`);
  rmSync(paths.out, { recursive: true, force: true });
  cpSync(join(SITE, "out"), paths.out, { recursive: true });
  const apiPid = Number(readFileSync(join(home, "api.pid"), "utf8"));
  let site;
  try {
    site = await startSite(paths.out, sitePort, paths.siteLog);
  } catch (error) {
    await stopApi();
    dropRoot();
    throw new CliError(1, error.message);
  }
  writeInstance(home, {
    client,
    league: leagueOf(client),
    launchedAt: new Date().toISOString(),
    tradesClosed,
    site,
    api: { url: apiUrl, port: apiPort, pid: apiPid },
    ...(season && { season }),
  });
  log(
    `ok: ${client} is live in ${((Date.now() - start) / 1000).toFixed(1)} s. Site ${site.url}, API ${apiUrl}`,
  );
  return 0;
}
