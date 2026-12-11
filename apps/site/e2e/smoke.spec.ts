/**
 * The smoke run of the verify skill: it starts its own site server and its own local API, each on a free port, builds
 * one client against that API, and runs the flows. Run it with pnpm smoke --out <dir> [--no-api] [<flow name> ...].
 */
import { test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PORTS_FILE } from "../scripts/run-ports.mjs";
import { buildEnv } from "./evidence";
import { holdPort, startApi } from "./local-api";
import { serveDir } from "./serve";
import { addSteps, flowsOfBuild, readFlows, routeOf, runSmoke, tradesClosedOf } from "./smoke";

// pnpm runs each script of the site in apps/site, so the repo root sits two folders up.
const ROOT = join(process.cwd(), "..", "..");
const FLOWS = join(ROOT, ".claude", "plugin", "skills", "verify", "flows.json");
// The wrapper scripts/smoke.mjs passes each option as an env value.
const OUT = process.env.SMOKE_OUT ?? "";
const STEPS = process.env.SMOKE_STEPS ?? "";
const CLIENT = process.env.SMOKE_CLIENT || "cpc";
const NAMES: string[] = JSON.parse(process.env.SMOKE_FLOWS || "[]");
// --no-api: the run starts no API, for a test of the site with the local API stopped.
const NO_API = process.env.SMOKE_NO_API === "1";

test(`the smoke run of ${CLIENT}`, async () => {
  test.skip(!OUT, "Run it with pnpm smoke --out <dir>.");
  // A run takes minutes, and the log has the time of each flow, so the run has no time limit.
  test.setTimeout(0);
  // Check the flow list, the names, and the added steps before the build, so a bad list stops the run in seconds.
  const all = readFlows(FLOWS);
  for (const name of NAMES) {
    if (!all.some((flow) => flow.name === name))
      throw new Error(`${FLOWS}: no flow is named "${name}"`);
  }
  const picked = NAMES.length > 0 ? all.filter((flow) => NAMES.includes(flow.name)) : all;
  const flows = (STEPS ? addSteps(picked, STEPS) : picked).map((flow) => ({
    ...flow,
    route: routeOf(flow.route, join(ROOT, "clients", CLIENT, "published")),
  }));
  // The server reads each file per request, so it starts before the build, and its origin is known before the API starts.
  const server = await serveDir(join(process.cwd(), "out"), 0);
  // The API allows only the origin of this server, and the build bakes the URL of this API into the export.
  const api = await (NO_API ? holdPort() : startApi({ origin: server.url, out: OUT })).catch(
    async (error) => {
      await server.close();
      throw error;
    },
  );
  console.log(
    `site ${server.url}, API ${api.url}${NO_API ? " (no API)" : `, API log ${join(OUT, "api.log")}`}`,
  );
  // The wrapper checks after the run that each port of the run is free.
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, PORTS_FILE), `${server.url}\n${api.url}\n`);
  try {
    const start = Date.now();
    // pnpm build runs the prebuild step too, which copies the published weeks of the client into public/.
    try {
      execFileSync("pnpm", ["build"], {
        env: buildEnv(CLIENT, api.url),
        encoding: "utf8",
        stdio: "pipe",
      });
    } catch (error) {
      const { stdout, stderr } = error as { stdout?: string; stderr?: string };
      throw new Error(`build ${CLIENT} failed:\n${stdout ?? ""}${stderr ?? ""}`);
    }
    console.log(`build ${CLIENT}: ${((Date.now() - start) / 1000).toFixed(1)} s`);
    // The build decides Trades closed, and it writes the value here. A closed build runs the closedSteps of a flow.
    const closed = tradesClosedOf(join(process.cwd(), "src", "generated", "client-values.ts"));
    console.log(`build ${CLIENT}: Trades ${closed ? "closed" : "open"}`);
    const { failures } = await runSmoke({
      flows: flowsOfBuild(flows, closed),
      client: CLIENT,
      url: server.url,
      api: api.url,
      out: OUT,
      log: (line) => console.log(line),
    });
    if (failures.length > 0) throw new Error(`The smoke run is red:\n${failures.join("\n")}`);
  } finally {
    await api.stop();
    await server.close();
  }
});
