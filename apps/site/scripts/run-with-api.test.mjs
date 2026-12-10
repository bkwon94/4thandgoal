/**
 * Tests of the wrapper of a run that starts its own processes: a smoke run or an evidence run.
 * Each test runs a real stand-in run through the real lock, and reads the process list and the ports after it.
 */
import { afterEach, describe, expect, it, setDefaultTimeout } from "bun:test";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PORTS_FILE } from "./run-ports.mjs";
import { runCommand } from "./run-with-api.mjs";

setDefaultTimeout(20_000);

const roots = [];
const outside = [];

afterEach(() => {
  for (const pid of outside.splice(0)) alive(pid) && process.kill(pid, "SIGKILL");
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function temp() {
  const root = mkdtempSync(join(tmpdir(), "run-with-api-"));
  roots.push(root);
  return root;
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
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

/* A node script that holds a free port of 127.0.0.1 until it is stopped, and writes the port into a file. */
function holder(root, name) {
  const script = join(root, `${name}.mjs`);
  writeFileSync(
    script,
    `import { createServer } from "node:net";
import { writeFileSync } from "node:fs";
const server = createServer().listen(0, "127.0.0.1", () => {
  writeFileSync(process.argv[2], String(server.address().port));
});`,
  );
  return script;
}

async function readWhenThere(file) {
  for (let tries = 0; tries < 200; tries += 1) {
    try {
      const text = readFileSync(file, "utf8");
      if (text) return text;
    } catch {}
    await new Promise((done) => setTimeout(done, 25));
  }
  throw new Error(`${file} never showed`);
}

/*
 * A stand-in run: it starts a child that holds a port and outlives the run, names the port in the ports file of the
 * run, writes the pid of the child, and exits with the code.
 */
function standInRun(root, out, code) {
  const child = holder(root, "left-behind");
  const run = join(root, "run.mjs");
  writeFileSync(
    run,
    `import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const portFile = ${JSON.stringify(join(root, "left-behind.port"))};
const left = spawn(process.execPath, [${JSON.stringify(child)}, portFile], { stdio: "ignore" });
left.unref();
writeFileSync(${JSON.stringify(join(root, "left-behind.pid"))}, String(left.pid));
const wait = () => { try { return readFileSync(portFile, "utf8"); } catch { return ""; } };
const timer = setInterval(() => {
  const port = wait();
  if (!port) return;
  clearInterval(timer);
  writeFileSync(${JSON.stringify(join(out, PORTS_FILE))}, "http://127.0.0.1:" + port + "\\n");
  process.exit(${code});
}, 25);`,
  );
  return [process.execPath, run];
}

const env = (root) => ({ ...process.env, HEAVY_RUN_FOLDER: join(root, "lock") });

describe("a run that starts its own processes", () => {
  it("stops each process that it started, frees its ports, and logs it", async () => {
    const root = temp();
    const out = temp();
    const lines = [];
    const code = await runCommand("smoke", standInRun(root, out, 0), env(root), out, (line) =>
      lines.push(line),
    );
    expect(code).toBe(0);
    const pid = Number(readFileSync(join(root, "left-behind.pid"), "utf8"));
    const port = Number(readFileSync(join(root, "left-behind.port"), "utf8"));
    expect(alive(pid)).toBe(false);
    expect(await portFree(port)).toBe(true);
    expect(lines).toEqual([
      "cleanup: stopped 1 leftover process of the run",
      `cleanup: port ${port} is free`,
    ]);
  });

  it("never stops a process that it did not start, even one that holds a port of its own", async () => {
    const root = temp();
    const out = temp();
    const portFile = join(root, "outside.port");
    const other = spawn(process.execPath, [holder(root, "outside"), portFile], {
      detached: true,
      stdio: "ignore",
    });
    outside.push(other.pid);
    const port = Number(await readWhenThere(portFile));
    const code = await runCommand("smoke", standInRun(root, out, 3), env(root), out, () => {});
    expect(code).toBe(3);
    expect(alive(other.pid)).toBe(true);
    expect(await portFree(port)).toBe(false);
  });

  it("logs that no process of the run is alive after a run that leaves none", async () => {
    const root = temp();
    const out = temp();
    const lines = [];
    const code = await runCommand(
      "smoke",
      [process.execPath, "-e", "process.exit(0)"],
      env(root),
      out,
      (line) => lines.push(line),
    );
    expect(code).toBe(0);
    expect(lines).toEqual(["cleanup: no process of the run is alive"]);
  });
});
