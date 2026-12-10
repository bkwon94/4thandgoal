/**
 * Runs one Playwright project whose test starts its own local API, and stops each process that the run started at the end.
 * The test stops its API, its browsers, and its server itself. This wrapper covers a signal, a test process that dies
 * before its stop, and a process that the run leaves behind. It stops only the processes of the run: the process group
 * of the run and the process group of its API. It never stops a process by its port.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HEAVY_RUN = fileURLToPath(new URL("../../../scripts/heavy_run.py", import.meta.url));

/* The file in apiOut where the test of the run names the URL of each server that it started, one per line. */
export const PORTS_FILE = "run.ports";

/* Kills the process group that apiOut/api.pid names, if the file is still there. The test removes it after a clean stop. */
function stopApi(apiOut) {
  const file = join(apiOut, "api.pid");
  if (!existsSync(file)) return;
  const pid = Number(readFileSync(file, "utf8"));
  try {
    // A pid of 0 means a command that never started. A kill of -0 would signal the group of this wrapper.
    if (pid > 0) process.kill(-pid, "SIGKILL");
  } catch {
    // The group is gone already.
  }
  rmSync(file, { force: true });
}

/* The pids of each process that is still alive in the process group of the run. */
function groupMembers(group) {
  return execFileSync("ps", ["-A", "-o", "pid=,pgid="], { encoding: "utf8" })
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/).map(Number))
    .filter(([pid, pgid]) => pgid === group && pid !== process.pid)
    .map(([pid]) => pid);
}

/* Kills each process that is left in the group of the run, and gives their count. */
function stopGroup(group) {
  const left = groupMembers(group);
  for (const pid of left) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // The process ended by itself.
    }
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

/* The ports that the test of the run named in apiOut/run.ports. */
function portsOf(apiOut) {
  const file = join(apiOut, PORTS_FILE);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((url) => Number(new URL(url).port));
}

/* Gives a stopped process a moment to close its ports, so the check below reads the state after the stop. */
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/*
 * Runs the command in one slot of the heavy-run lock, in its own process group, and gives its exit code. Then it stops
 * the API and each process left in the group, checks each port of the run, and logs one line for each.
 */
export function runCommand(name, command, env, apiOut, log = console.log) {
  // detached gives the run its own process group, so the cleanup finds each process that the run started.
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

/* Runs the project with the env, and exits with its status. The test of the project writes api.pid into apiOut. */
export async function runProject(project, env, apiOut) {
  const command = ["pnpm", "exec", "playwright", "test", `--project=${project}`];
  process.exit(await runCommand(project, command, env, apiOut));
}
