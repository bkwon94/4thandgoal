/**
 * Tests of each check of Doctor on real processes, real ports, real files, and a real git repo.
 */
import { afterAll, describe, expect, it } from "bun:test";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CHECKS, runChecks } from "./doctor.mjs";
import { pathsOf } from "./instance.mjs";
import { fingerprint } from "./source.mjs";

const roots = [];
const children = [];
const servers = [];

afterAll(() => {
  for (const child of children) child.kill("SIGKILL");
  for (const server of servers) server.close();
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

function tempDir() {
  const root = mkdtempSync(join(tmpdir(), "verify-doctor-"));
  roots.push(root);
  return root;
}

/* A real server of this test process on a free port, with one handler. */
async function serve(handler) {
  const server = createServer(handler);
  servers.push(server);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address();
  return { port, url: `http://127.0.0.1:${port}` };
}

/* A sleep in its own process group, as the API runs. */
function sleeper() {
  const child = spawn("sleep", ["60"], { detached: true, stdio: "ignore" });
  children.push(child);
  return child.pid;
}

/* The pid of a process that ran and ended. */
function deadPid() {
  return spawnSync("sh", ["-c", "echo $$"], { encoding: "utf8" }).stdout.trim() * 1;
}

const git = (cwd, ...args) => spawnSync("git", args, { cwd, encoding: "utf8" });

/* A git repo with one site file, committed, and the fingerprint of its source at launch. */
function sourceRepo() {
  const root = tempDir();
  mkdirSync(join(root, "apps", "site"), { recursive: true });
  writeFileSync(join(root, "apps", "site", "page.tsx"), "export const page = 1;\n");
  git(root, "init", "-q");
  git(root, "add", ".");
  git(root, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "seed");
  const home = join(root, ".verify");
  mkdirSync(home);
  writeFileSync(pathsOf(home).source, JSON.stringify(fingerprint(root, ["apps/site"])));
  return { root, home };
}

const check = (name) => CHECKS.find((each) => each.name === name).run;

const instanceOf = (overrides = {}) => ({
  client: "cpc",
  league: "Cornerstone Fantasy Football League",
  launchedAt: "2026-12-11T00:00:00.000Z",
  site: { url: "http://127.0.0.1:1", port: 1, pid: process.pid },
  api: { url: "http://127.0.0.1:2", port: 2, pid: process.pid },
  ...overrides,
});

describe("the checks of Doctor", () => {
  it("names each check in a fixed order", () => {
    expect(CHECKS.map((each) => each.name)).toEqual([
      "site process",
      "API process",
      "site port",
      "API port",
      "site page",
      "API health",
      "API URL in the served code",
      "source of the build",
    ]);
  });

  it("sees a live site process and a dead one", async () => {
    const live = await check("site process")(
      instanceOf({ site: { ...instanceOf().site, pid: sleeper() } }),
      {},
    );
    const dead = await check("site process")(
      instanceOf({ site: { ...instanceOf().site, pid: deadPid() } }),
      {},
    );
    expect(live.ok).toBe(true);
    expect(dead.ok).toBe(false);
    expect(dead.detail).toContain("not running");
  });

  it("sees a live API process group and a dead one", async () => {
    const live = await check("API process")(
      instanceOf({ api: { ...instanceOf().api, pid: sleeper() } }),
      {},
    );
    const dead = await check("API process")(
      instanceOf({ api: { ...instanceOf().api, pid: deadPid() } }),
      {},
    );
    expect(live.ok).toBe(true);
    expect(dead.ok).toBe(false);
  });

  it("passes the site port only when the site pid owns it", async () => {
    const { port, url } = await serve((_, response) => response.end());
    const mine = await check("site port")(
      instanceOf({ site: { url, port, pid: process.pid } }),
      {},
    );
    const other = await check("site port")(instanceOf({ site: { url, port, pid: sleeper() } }), {});
    expect(mine.ok).toBe(true);
    expect(other.ok).toBe(false);
    expect(other.detail).toContain(String(process.pid));
  });

  it("passes the API port only when a process of the API group owns it", async () => {
    const { port, url } = await serve((_, response) => response.end());
    const group =
      spawnSync("ps", ["-o", "pgid=", "-p", String(process.pid)], {
        encoding: "utf8",
      }).stdout.trim() * 1;
    const mine = await check("API port")(instanceOf({ api: { url, port, pid: group } }), {});
    const other = await check("API port")(instanceOf({ api: { url, port, pid: sleeper() } }), {});
    expect(mine.ok).toBe(true);
    expect(other.ok).toBe(false);
  });

  it("fails a port that no process holds", async () => {
    const { port, url } = await serve((_, response) => response.end());
    servers.pop().close();
    const result = await check("site port")(
      instanceOf({ site: { url, port, pid: process.pid } }),
      {},
    );
    expect(result.ok).toBe(false);
    expect(result.detail).toContain("no process listens");
  });

  it("passes the site page only when it names the league of the client", async () => {
    const page = await serve((_, response) =>
      response.end("<title>Cornerstone Fantasy Football League</title>"),
    );
    const other = await serve((_, response) => response.end("<title>NorCal Apex 6</title>"));
    const good = await check("site page")(instanceOf({ site: { ...page, pid: process.pid } }), {});
    const bad = await check("site page")(instanceOf({ site: { ...other, pid: process.pid } }), {});
    expect(good.ok).toBe(true);
    expect(bad.ok).toBe(false);
    expect(bad.detail).toContain("Cornerstone Fantasy Football League");
  });

  it("fails the site page in the time limit of the GET when the page trickles in and never ends", async () => {
    const timers = [];
    const slow = await serve((_, response) => {
      response.write("<title>");
      timers.push(setInterval(() => response.write(" "), 500));
    });
    const start = Date.now();
    const result = await check("site page")(
      instanceOf({ site: { ...slow, pid: process.pid } }),
      {},
    );
    for (const timer of timers) clearInterval(timer);
    expect(result.ok).toBe(false);
    expect(result.detail).toContain("no answer in 3000 ms");
    expect(Date.now() - start).toBeLessThan(5000);
  }, 15_000);

  it("passes the API health only on a 200 from /health", async () => {
    const healthy = await serve((request, response) => {
      response.statusCode = request.url === "/health" ? 200 : 404;
      response.end();
    });
    const sick = await serve((_, response) => {
      response.statusCode = 503;
      response.end();
    });
    expect((await check("API health")(instanceOf({ api: { ...healthy, pid: 1 } }), {})).ok).toBe(
      true,
    );
    const bad = await check("API health")(instanceOf({ api: { ...sick, pid: 1 } }), {});
    expect(bad.ok).toBe(false);
    expect(bad.detail).toContain("503");
  });

  it("passes the served code only when it holds the API URL of the instance", async () => {
    const home = tempDir();
    const chunks = join(pathsOf(home).out, "_next", "static", "chunks");
    mkdirSync(chunks, { recursive: true });
    writeFileSync(join(chunks, "a.js"), 'const api="http://127.0.0.1:2";');
    expect((await check("API URL in the served code")(instanceOf(), { home })).ok).toBe(true);
    const other = instanceOf({ api: { url: "http://127.0.0.1:3", port: 3, pid: 1 } });
    const bad = await check("API URL in the served code")(other, { home });
    expect(bad.ok).toBe(false);
    expect(bad.detail).toContain("http://127.0.0.1:3");
  });

  it("passes the served code when only a served page holds the API URL, as when a server component passes it", async () => {
    const home = tempDir();
    const { out } = pathsOf(home);
    const chunks = join(out, "_next", "static", "chunks");
    mkdirSync(chunks, { recursive: true });
    writeFileSync(join(chunks, "a.js"), "const page=1;");
    writeFileSync(join(out, "index.html"), '<script>{"url":"http://127.0.0.1:2"}</script>');
    expect((await check("API URL in the served code")(instanceOf(), { home })).ok).toBe(true);
    const other = instanceOf({ api: { url: "http://127.0.0.1:3", port: 3, pid: 1 } });
    expect((await check("API URL in the served code")(other, { home })).ok).toBe(false);
  });

  it("fails the source of the build on a changed tracked file and on an untracked file, and names the file", async () => {
    const { root, home } = sourceRepo();
    const same = await check("source of the build")(instanceOf(), {
      home,
      root,
      paths: ["apps/site"],
    });
    expect(same.ok).toBe(true);
    writeFileSync(join(root, "apps", "site", "page.tsx"), "export const page = 1;\n\n");
    const changed = await check("source of the build")(instanceOf(), {
      home,
      root,
      paths: ["apps/site"],
    });
    expect(changed.ok).toBe(false);
    expect(changed.detail).toContain("apps/site/page.tsx");
    git(root, "checkout", "--", ".");
    writeFileSync(join(root, "apps", "site", "extra.tsx"), "export {};\n");
    const added = await check("source of the build")(instanceOf(), {
      home,
      root,
      paths: ["apps/site"],
    });
    expect(added.ok).toBe(false);
    expect(added.detail).toContain("apps/site/extra.tsx");
  });

  it("gives one line per check, and each line starts with ok or fail", async () => {
    const { root, home } = sourceRepo();
    const results = await runChecks(
      instanceOf({ site: { url: "http://127.0.0.1:1", port: 1, pid: deadPid() } }),
      {
        home,
        root,
        paths: ["apps/site"],
      },
    );
    expect(results).toHaveLength(CHECKS.length);
    for (const result of results) expect(result.line).toMatch(/^(ok|fail) /);
    expect(results.find((each) => each.name === "site process").line).toStartWith(
      "fail site process:",
    );
  });
});
