import { expect, test } from "@playwright/test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startApi } from "./local-api";

const roots: string[] = [];

test.afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

function temp(): string {
  const root = mkdtempSync(join(tmpdir(), "local-api-"));
  roots.push(root);
  return root;
}

function standIn(root: string) {
  const server = join(root, "server.mjs");
  writeFileSync(
    server,
    `import { createServer } from "node:http";
const port = Number(process.argv[2]);
createServer((request, response) => response.end("ok")).listen(port, "127.0.0.1", () => {
  console.log("INFO:     Uvicorn running on http://127.0.0.1:" + port + " (Press CTRL+C to quit)");
});`,
  );
  const parent = join(root, "parent.mjs");
  writeFileSync(
    parent,
    `import { spawn } from "node:child_process";
spawn(process.execPath, [${JSON.stringify(server)}, process.argv[2]], { stdio: "inherit" });`,
  );
  return (port: number) => [process.execPath, parent, String(port)];
}

function groupAlive(pid: number): boolean {
  try {
    process.kill(-pid, 0);
    return true;
  } catch {
    return false;
  }
}

test("stop ends the whole process group of the API, so no process of it holds its port", async () => {
  const out = temp();
  const api = await startApi({ origin: "http://127.0.0.1:1", out, command: standIn(out) });
  const pid = Number(readFileSync(join(out, "api.pid"), "utf8"));
  expect((await fetch(`${api.url}/health`)).status).toBe(200);
  await api.stop();
  expect(groupAlive(pid)).toBe(false);
  await expect(fetch(`${api.url}/health`)).rejects.toThrow();
});

test("an API that exits fails the start with its log, even when a server of another run answers /health on its port", async () => {
  const out = temp();
  const other = createServer((request, response) => response.end("ok"));
  await new Promise<void>((done) => other.listen(0, "127.0.0.1", done));
  const { port } = other.address() as AddressInfo;
  try {
    const exits = () => [
      process.execPath,
      "-e",
      'console.log("ERROR: [Errno 48] address already in use"); process.exit(3)',
    ];
    const start = startApi({
      origin: "http://127.0.0.1:1",
      out,
      port,
      command: exits,
      timeoutMs: 10_000,
    });
    await expect(start).rejects.toThrow(
      /the API exited with code 3 before it was ready[\s\S]*address already in use/,
    );
  } finally {
    await new Promise<void>((done) => other.close(() => done()));
  }
});
