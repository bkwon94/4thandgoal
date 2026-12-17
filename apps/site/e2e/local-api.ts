import { spawn } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { join } from "node:path";

export type LocalApi = { url: string; stop: () => Promise<void> };

export type ApiOptions = {
  origin: string;
  out: string;
  port?: number;
  command?: (port: number, origin: string) => string[];
  repo?: string;
  timeoutMs?: number;
};

const API_APP = join(process.cwd(), "..", "api");

const makeTarget = (port: number, origin: string) => [
  "make",
  "-C",
  API_APP,
  "api-evidence",
  `API_PORT=${port}`,
  `API_ORIGIN=${origin}`,
];

const STOP_MS = 5000;

export async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as { port: number };
  await new Promise<void>((done) => server.close(() => done()));
  return port;
}

export async function holdPort(): Promise<LocalApi> {
  const server: Server = createServer((socket) => socket.destroy());
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as { port: number };
  return {
    url: `http://127.0.0.1:${port}`,
    stop: () => new Promise<void>((done) => server.close(() => done())),
  };
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

function groupAlive(pid: number): boolean {
  if (pid <= 0) return false;
  try {
    process.kill(-pid, 0);
    return true;
  } catch {
    return false;
  }
}

function signalGroup(pid: number, signal: NodeJS.Signals): void {
  // WARNING: process.kill with a pid of -0 signals the group of this test process, so a pid of 0 returns first.
  if (pid <= 0) return;
  try {
    process.kill(-pid, signal);
  } catch {}
}

function tail(log: string): string {
  return readFileSync(log, "utf8").split("\n").slice(-30).join("\n");
}

export async function startApi(options: ApiOptions): Promise<LocalApi> {
  const port = options.port ?? (await freePort());
  const url = `http://127.0.0.1:${port}`;
  mkdirSync(options.out, { recursive: true });
  const log = join(options.out, "api.log");
  const pidFile = join(options.out, "api.pid");
  const fd = openSync(log, "w");
  const [command, ...args] = options.command
    ? options.command(port, options.origin)
    : [...makeTarget(port, options.origin), ...(options.repo ? [`API_REPO=${options.repo}`] : [])];
  // WARNING: Node spawn with detached starts a new process group, so one group signal stops make, uv, and uvicorn.
  const child = spawn(command, args, {
    detached: true,
    stdio: ["ignore", fd, fd],
    env: process.env,
  });
  closeSync(fd);
  const pid = child.pid ?? 0;
  writeFileSync(pidFile, String(pid));
  let exited: number | string | null = null;
  child.on("exit", (code, signal) => {
    exited = code ?? signal ?? "unknown";
  });
  child.on("error", (error) => {
    exited = error.message;
  });
  const backstop = () => signalGroup(pid, "SIGKILL");
  process.on("exit", backstop);

  const stop = async () => {
    process.off("exit", backstop);
    signalGroup(pid, "SIGTERM");
    for (const start = Date.now(); groupAlive(pid) && Date.now() - start < STOP_MS;)
      await pause(100);
    signalGroup(pid, "SIGKILL");
    for (const start = Date.now(); groupAlive(pid) && Date.now() - start < STOP_MS;)
      await pause(100);
    rmSync(pidFile, { force: true });
  };

  const ready = `Uvicorn running on ${url}`;
  const timeout = options.timeoutMs ?? 180_000;
  for (const start = Date.now(); Date.now() - start < timeout; await pause(250)) {
    if (exited !== null) {
      await stop();
      throw new Error(
        `the API exited with code ${exited} before it was ready on ${url}. The last lines of ${log}:\n${tail(log)}`,
      );
    }
    if (!readFileSync(log, "utf8").includes(ready)) continue;
    const status = await fetch(`${url}/health`).then(
      (response) => response.status,
      () => 0,
    );
    if (status === 200) return { url, stop };
  }
  await stop();
  throw new Error(
    `the API is not ready on ${url} after ${timeout} ms. The last lines of ${log}:\n${tail(log)}`,
  );
}
