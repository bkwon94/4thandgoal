/** The processes and the ports of an instance: alive, owner, and stop. */
import { execFileSync } from "node:child_process";
import { createServer } from "node:net";

const STOP_MS = 5000;

/* The time limit of one call of lsof or ps. A call past it throws, so a stalled call never holds a command. */
const CALL_MS = 5000;

/* The output of a call of lsof or ps. Its time limit throws. Any other failure gives null. */
function callOutput(command, args) {
  try {
    return execFileSync(command, args, { encoding: "utf8", timeout: CALL_MS });
  } catch (error) {
    if (error.code === "ETIMEDOUT") throw new Error(`${command} gave no answer in ${CALL_MS} ms`);
    return null;
  }
}

export const pause = (ms) => new Promise((done) => setTimeout(done, ms));

function signal(target, name) {
  try {
    process.kill(target, name);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

/* Whether a process lives. A signal of 0 checks and sends nothing. */
export const isAlive = (pid) => pid > 0 && signal(pid, 0);

/* Whether a process group has a process. */
export const isGroupAlive = (pid) => pid > 0 && signal(-pid, 0);

/* The pids that listen on a TCP port of this machine. lsof exits 1 when no process listens. */
export function listenerPids(port) {
  const output = callOutput("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"]) ?? "";
  return output.split("\n").filter(Boolean).map(Number);
}

/* The process group of a pid, or 0 for a process that is gone. */
export function groupOf(pid) {
  return Number(callOutput("ps", ["-o", "pgid=", "-p", String(pid)])?.trim() ?? 0);
}

export async function isPortFree(port) {
  const server = createServer();
  const free = await new Promise((done) => {
    server.once("error", () => done(false));
    server.listen(port, "127.0.0.1", () => done(true));
  });
  if (free) await new Promise((done) => server.close(done));
  return free;
}

/*
 * Stops one process, or one process group with group set: SIGTERM, then SIGKILL after 5 s. It gives false for a process
 * that was not alive.
 */
export async function stopProcess(pid, { group = false } = {}) {
  const target = group ? -pid : pid;
  const alive = () => (group ? isGroupAlive(pid) : isAlive(pid));
  if (!alive()) return false;
  for (const name of ["SIGTERM", "SIGKILL"]) {
    signal(target, name);
    for (const start = Date.now(); alive() && Date.now() - start < STOP_MS;) await pause(50);
    if (!alive()) break;
  }
  return true;
}
