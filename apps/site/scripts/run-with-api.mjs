import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PORTS_FILE } from "./run-ports.mjs";

const HEAVY_RUN = fileURLToPath(new URL("../../../scripts/heavy_run.py", import.meta.url));

function stopApi(apiOut) {
  const file = join(apiOut, "api.pid");
  if (!existsSync(file)) return;
  const pid = Number(readFileSync(file, "utf8"));
  try {
    if (pid > 0) process.kill(-pid, "SIGKILL");
  } catch {}
  rmSync(file, { force: true });
}

function groupMembers(group) {
  return execFileSync("ps", ["-A", "-o", "pid=,pgid="], { encoding: "utf8" })
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/).map(Number))
    .filter(([pid, pgid]) => pgid === group && pid !== process.pid)
    .map(([pid]) => pid);
}

function stopGroup(group) {
  const left = groupMembers(group);
  for (const pid of left) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {}
  }
  return left.length;
}

async function portFree(port) {
  const server = createServer();
  const free = await new Promise((done) => {
    server.once("error", () => done(false));
    server.listen(port, "127.0.0.1", () => done(true));
  });
  if (free) await new Promise((done) => server.close(done));
  return free;
}

function portsOf(apiOut) {
  const file = join(apiOut, PORTS_FILE);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((url) => Number(new URL(url).port));
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

export function runCommand(name, command, env, apiOut, log = console.log) {
  const run = spawn("python3", ["-B", HEAVY_RUN, name, "--", ...command], {
    env,
    stdio: "inherit",
    detached: true,
  });
  const forward = (signal) => {
    run.kill(signal);
    stopApi(apiOut);
  };
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, forward);
  return new Promise((done) => {
    run.on("exit", async (code) => {
      for (const each of ["SIGINT", "SIGTERM"]) process.off(each, forward);
      stopApi(apiOut);
      const stopped = stopGroup(run.pid);
      log(
        stopped === 0
          ? "cleanup: no process of the run is alive"
          : `cleanup: stopped ${stopped} leftover ${stopped === 1 ? "process" : "processes"} of the run`,
      );
      if (stopped > 0) await pause(200);
      for (const port of portsOf(apiOut))
        log(`cleanup: port ${port} is ${(await portFree(port)) ? "free" : "still held"}`);
      done(code ?? 1);
    });
  });
}

export async function runProject(project, env, apiOut) {
  const command = ["pnpm", "exec", "playwright", "test", `--project=${project}`];
  process.exit(await runCommand(project, command, env, apiOut));
}
