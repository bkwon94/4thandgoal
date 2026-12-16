import { execFileSync } from "node:child_process";
import { createServer } from "node:net";

const STOP_MS = 5000;

const CALL_MS = 5000;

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

export const isAlive = (pid) => pid > 0 && signal(pid, 0);

export const isGroupAlive = (pid) => pid > 0 && signal(-pid, 0);

export function listenerPids(port) {
  const output = callOutput("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"]) ?? "";
  return output.split("\n").filter(Boolean).map(Number);
}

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
