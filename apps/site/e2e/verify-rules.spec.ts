/**
 * Proves the CLI verify on a real instance of cpc: the launch, Doctor, a browser session in WebKit and in Chromium, a
 * failed action, a second launch, map drive, the smoke run on a green and on a red instance, the count of builds, and the
 * cleanup. The tests share one instance in a temp folder,
 * so they run in order. bin/verify needs Node 24 and the API needs uv. A local runner without them skips the file, and a
 * CI runner without them fails it, so a broken runner of CI cannot hide the tests.
 */
import { expect, test } from "@playwright/test";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const ROOT = join(process.cwd(), "..", "..");
const VERIFY = join(ROOT, "bin", "verify");
const HOME = mkdtempSync(join(tmpdir(), "verify-rules-"));
const PROOF = join(HOME, "proof");
const ENV = {
  ...process.env,
  VERIFY_HOME: HOME,
  PATH: `${dirname(process.execPath)}:${process.env.PATH ?? ""}`,
};
const NODE_READY = Number(process.versions.node.split(".")[0]) >= 24;
const UV_READY = spawnSync("uv", ["--version"]).status === 0;
const READY = NODE_READY && UV_READY;
if (process.env.CI && !READY) {
  throw new Error(
    `CI must run verify-rules.spec.ts, and bin/verify needs Node 24 and uv. Node: ${process.versions.node}. uv: ${UV_READY ? "found" : "missing"}.`,
  );
}

type Run = { code: number | null; lines: string[]; last: string; ms: number };

function verify(...args: string[]): Run {
  return verifyAt(HOME, ...args);
}

/* Runs bin/verify with the instance folder home. */
function verifyAt(home: string, ...args: string[]): Run {
  const start = Date.now();
  const result = spawnSync(VERIFY, args, {
    env: { ...ENV, VERIFY_HOME: home },
    cwd: HOME,
    encoding: "utf8",
    timeout: 600_000,
  });
  const lines = `${result.stdout}${result.stderr}`.trim().split("\n");
  return { code: result.status, lines, last: lines.at(-1) ?? "", ms: Date.now() - start };
}

type Instance = {
  tradesClosed: boolean;
  site: { pid: number; port: number };
  api: { pid: number; port: number };
};
type Session = { pid: number; port: number; browserPid: number };

const instance = (): Instance => JSON.parse(readFileSync(join(HOME, "instance.json"), "utf8"));
const session = (): Session => JSON.parse(readFileSync(join(HOME, "browser.json"), "utf8"));
const builds = () =>
  readFileSync(join(HOME, "launch.log"), "utf8").match(/^build cpc: [\d.]+ s$/gm)?.length ?? 0;

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function groupAlive(pid: number): boolean {
  try {
    process.kill(-pid, 0);
    return true;
  } catch {
    return false;
  }
}

function portFree(port: number): Promise<boolean> {
  const server = createServer();
  return new Promise((done) => {
    server.once("error", () => done(false));
    server.listen(port, "127.0.0.1", () => server.close(() => done(true)));
  });
}

test.describe.configure({ mode: "serial", timeout: 600_000 });
test.skip(!READY, "bin/verify needs Node 24, and the local API needs uv.");

test.afterAll(() => {
  if (existsSync(join(HOME, "instance.json")) || existsSync(join(HOME, "browser.json")))
    verify("cleanup");
  rmSync(HOME, { recursive: true, force: true });
});

test("a launch of cpc ends with ok: and the two URLs, and Doctor passes each check", () => {
  const launch = verify("launch", "--client", "cpc");
  expect(launch.code, launch.lines.join("\n")).toBe(0);
  expect(launch.last).toMatch(
    /^ok: cpc is live .* Site http:\/\/127\.0\.0\.1:\d+, API http:\/\/127\.0\.0\.1:\d+$/,
  );
  const doctor = verify("doctor");
  expect(doctor.code, doctor.lines.join("\n")).toBe(0);
  expect(doctor.lines.slice(0, -1).map((line) => line.split(":")[0])).toEqual([
    "ok site process",
    "ok API process",
    "ok site port",
    "ok API port",
    "ok site page",
    "ok API health",
    "ok API URL in the served code",
    "ok source of the build",
  ]);
  expect(doctor.last).toMatch(/^ok: 8 of 8 checks pass/);
});

test("a WebKit session at 390x660 keeps its page between calls through the passphrase sheet", () => {
  const steps = [
    ["browser", "open", "/", "--size", "phone"],
    ["browser", "click", "--role", "radio"],
    ["browser", "expect", "--role", "dialog", "--name", "Suggestions", "--wait", "10"],
    ["browser", "click", "--role", "button", "--name", "Skip"],
    ["browser", "click", "--role", "button", "--name", "who has the best roster"],
    ["browser", "expect", "--role", "dialog", "--name", "What is the league passphrase?"],
    ["browser", "expect", "--role", "textbox", "--name", "League passphrase", "--focused"],
  ];
  for (const step of steps) {
    const run = verify(...step);
    expect(run.code, `${step.join(" ")}\n${run.lines.join("\n")}`).toBe(0);
    expect(run.last).toMatch(/^ok:/);
  }
  expect(verify("browser", "open", "/").last).toBe("next: bin/verify browser close");
});

test("a failed action exits 1 in 5 s or less, with the ARIA snapshot and a fail: line", () => {
  const run = verify("browser", "click", "--role", "button", "--name", "No such button");
  expect(run.code).toBe(1);
  expect(run.ms).toBeLessThanOrEqual(5000);
  expect(run.lines.some((line) => line.includes('dialog "What is the league passphrase?"'))).toBe(
    true,
  );
  expect(run.last).toMatch(/^fail: click role button/);
});

test("a closed session exits 2 and names the open", () => {
  const close = verify("browser", "close");
  expect(close.code).toBe(0);
  const run = verify("browser", "expect", "--role", "dialog");
  expect(run.code).toBe(2);
  expect(run.last).toBe("next: bin/verify browser open <route>");
});

test("a Chromium session at the desktop size shows The Ladder and writes a shot 1280 px wide", () => {
  expect(verify("browser", "open", "/rankings/", "--size", "desktop").last).toContain(
    "in chromium at 1280x800",
  );
  expect(verify("browser", "expect", "--role", "heading", "--name", "The Ladder").code).toBe(0);
  const shot = verify("browser", "screenshot", "--path", join(PROOF, "ladder.png"));
  expect(shot.last).toMatch(/^ok: wrote a 1280x800 shot/);
  expect(readFileSync(join(PROOF, "ladder.png")).readUInt32BE(16)).toBe(1280);
  expect(verify("browser", "close").code).toBe(0);
});

test("a second launch exits 2, starts no build, and names the cleanup", () => {
  const before = builds();
  const run = verify("launch", "--client", "cpc");
  expect(run.code).toBe(2);
  expect(run.last).toBe("next: bin/verify cleanup");
  expect(builds()).toBe(before);
  expect(verify("doctor").code).toBe(0);
});

/* A fixture map with one feature, power-rankings.md, whose recipe holds the given bullets. */
function fixtureMap(bullets: string[]): string {
  const features = join(HOME, `map-${Date.now()}`, "features");
  mkdirSync(features, { recursive: true });
  writeFileSync(
    join(features, "power-rankings.md"),
    [
      "# Power rankings",
      "",
      "The power rankings rank each team of the league.",
      "",
      "## Sub-features",
      "",
      "- `ladder-open` shows the ladder.",
      "",
      "## How to get to it (user POV)",
      "",
      "- Open the route `/rankings/`.",
      "",
      "## Driving it with verify",
      "",
      "Preconditions:",
      "",
      "- An instance of cpc is live.",
      "",
      ...bullets,
      "",
      "## Gotchas",
      "",
      "- None.",
      "",
    ].join("\n"),
  );
  writeFileSync(join(features, "README.md"), "# Fixture\n");
  return features;
}

const OPEN =
  "- **Open the ladder.** Run `bin/verify browser open /rankings/ --size phone`. The page opens.";
const CLOSE = "- **Close.** Run `bin/verify browser close`. The session ends.";

test("map drive runs a green recipe in order, with one ok: line per bullet and the proof in --out", () => {
  const map = fixtureMap([
    OPEN,
    '- **See the ladder.** Run `bin/verify browser expect --role heading --name "The Ladder"`. The heading shows.',
    "- **Proof.** Run `bin/verify browser snapshot --aria --path <proof>/ladder.aria.txt`. The file holds the ladder.",
    CLOSE,
  ]);
  const run = verify("map", "drive", "power-rankings", "--map", map, "--out", join(PROOF, "green"));
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.lines.filter((line) => /^(ok|skipped|fail):/.test(line))).toEqual([
    "ok: Open the ladder",
    "ok: See the ladder",
    "ok: Proof",
    "ok: Close",
    "ok: drove power-rankings: 4 ok, 0 skipped",
  ]);
  expect(readFileSync(join(PROOF, "green", "ladder.aria.txt"), "utf8")).toContain(
    'heading "The Ladder"',
  );
  expect(verify("browser", "close").code).toBe(2);
});

test("map drive runs a command with <season> as the current season of the instance", () => {
  const map = fixtureMap([
    "- **Name the season.** Run `bin/verify run --out <proof>/season -- echo <season>`. The output holds the season.",
  ]);
  const run = verify(
    "map",
    "drive",
    "power-rankings",
    "--map",
    map,
    "--out",
    join(PROOF, "season"),
  );
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.lines).toContainEqual(
    expect.stringMatching(/^\$ bin\/verify run --out \S+ -- echo \d{4}$/),
  );
  expect(readFileSync(join(PROOF, "season", "season", "output.txt"), "utf8")).toMatch(/^\d{4}$/m);
});

test("map drive stops at the first failed command, names its bullet, and closes the session", () => {
  const map = fixtureMap([
    OPEN,
    '- **See the stairs.** Run `bin/verify browser expect --role heading --name "The Stairs"`. The heading shows.',
    CLOSE,
  ]);
  const run = verify("map", "drive", "power-rankings", "--map", map, "--out", join(PROOF, "red"));
  expect(run.code).toBe(1);
  expect(run.lines.some((line) => line.includes('heading "The Ladder"'))).toBe(true);
  expect(run.last).toBe(
    'fail: See the stairs: bin/verify browser expect --role heading --name "The Stairs" exited 1',
  );
  expect(run.lines).not.toContain("ok: Close");
  expect(verify("browser", "close").code).toBe(2);
});

test("map drive skips a bullet whose condition differs from the build, and runs the one that matches", () => {
  const closed = instance().tradesClosed;
  const [runs, skips] = closed
    ? ["Trades closed", "Trades open"]
    : ["Trades open", "Trades closed"];
  const map = fixtureMap([
    OPEN,
    `- **Match (${runs}).** Run \`bin/verify browser expect --role heading --name "The Ladder"\`. The heading shows.`,
    `- **Differ (${skips}).** Run \`bin/verify browser expect --role heading --name "No such heading"\`. Nothing shows.`,
    CLOSE,
  ]);
  const run = verify("map", "drive", "power-rankings", "--map", map, "--out", join(PROOF, "skip"));
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.lines).toContain(`ok: Match (${runs})`);
  expect(run.lines).toContain(`skipped: Differ (${skips}): the build of cpc has ${runs}`);
  expect(run.last).toBe("ok: drove power-rankings: 3 ok, 1 skipped");
});

test("map drive skips a bullet whose sizes do not hold the size of the session", () => {
  const map = fixtureMap([
    OPEN,
    '- **Menu (phone, tablet).** Run `bin/verify browser expect --role button --name "Open the menu"`. The button shows.',
    '- **Site menu (tablet-wide, desktop).** Run `bin/verify browser expect --role navigation --name "Site menu"`. The navigation shows.',
    CLOSE,
  ]);
  const run = verify("map", "drive", "power-rankings", "--map", map, "--out", join(PROOF, "sizes"));
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.lines).toContain("ok: Menu (phone, tablet)");
  expect(run.lines).toContain(
    "skipped: Site menu (tablet-wide, desktop): the browser session has the size phone",
  );
  expect(run.last).toBe("ok: drove power-rankings: 3 ok, 1 skipped");
});

const RECORD = join(PROOF, "record");
const recordLines = (folder: string) =>
  readFileSync(join(folder, "session.txt"), "utf8").trimEnd().split("\n");

/* The lines of the record from the $ line of the command that starts with start, up to the next $ line. */
function blockOf(lines: string[], start: string): string[] {
  const from = lines.findIndex((line) => line.startsWith(`$ bin/verify ${start}`));
  expect(from, `no $ line for ${start}`).toBeGreaterThanOrEqual(0);
  const to = lines.findIndex((line, index) => index > from && line.startsWith("$ "));
  return lines.slice(from, to === -1 ? undefined : to);
}

test("a recorded session writes the open, the sub-feature id, the entry point, and each command with its state", () => {
  const folder = join(RECORD, "green");
  const steps = [
    [
      "browser",
      "open",
      "/rankings/",
      "--size",
      "phone",
      "--record",
      folder,
      "--feature",
      "ladder-week",
      "--entry",
      "the route /rankings/",
    ],
    ["browser", "click", "--role", "tab", "--name", "Week 12"],
    ["browser", "expect", "--role", "tabpanel", "--name", "Week 12"],
    ["browser", "snapshot", "--aria", "--path", join(folder, "week-12.aria.txt")],
    ["browser", "screenshot", "--path", join(folder, "week-12.png")],
    ["browser", "close"],
  ];
  for (const step of steps) {
    const run = verify(...step);
    expect(run.code, `${step.join(" ")}\n${run.lines.join("\n")}`).toBe(0);
    if (step[1] === "open") expect(run.lines).toContain(`recorded: ${join(folder, "session.txt")}`);
  }
  const lines = recordLines(folder);
  expect(lines[0]).toMatch(/^\$ bin\/verify browser open \/rankings\/ --size phone --record /);
  expect(lines[1]).toBe("feature: ladder-week of power-rankings.md (Power rankings)");
  expect(lines[2]).toBe("entry: the route /rankings/");
  expect(lines.filter((line) => line.startsWith("$ "))).toHaveLength(steps.length);
  for (const step of [
    "browser open",
    "browser click",
    "browser expect",
    "browser snapshot",
    "browser screenshot",
    "browser close",
  ])
    expect(
      blockOf(lines, step).filter((line) => line.startsWith("ok:")),
      step,
    ).toHaveLength(1);
  const click = blockOf(lines, "browser click");
  expect(click[0]).toBe("$ bin/verify browser click --role tab --name 'Week 12'");
  expect(click).toContainEqual(
    expect.stringMatching(
      /^state: the ARIA snapshot of http:\/\/127\.0\.0\.1:\d+\/rankings\/\S* after the command:$/,
    ),
  );
  expect(click).toContainEqual(expect.stringMatching(/^ {2,}- tab "Week 12" \[selected\]/));
  expect(blockOf(lines, "browser open")).toContainEqual(
    expect.stringContaining('heading "The Ladder"'),
  );
  expect(readFileSync(join(folder, "week-12.aria.txt"), "utf8")).toContain(
    'tab "Week 12" [selected]',
  );
});

test("a failed command of a recorded session writes the ARIA snapshot, and the note writes the unreachable line", () => {
  const relative = join("proof", "record", "unreachable");
  const folder = join(HOME, relative);
  const open = verify(
    "browser",
    "open",
    "/rankings/",
    "--record",
    relative,
    "--feature",
    "ladder-details",
    "--entry",
    "the route /rankings/",
  );
  expect(open.code, open.lines.join("\n")).toBe(0);
  expect(open.lines).toContain(`recorded: ${join(relative, "session.txt")}`);
  const early = verify("browser", "note", "--unreachable", "No precondition is missing");
  expect(early.code).toBe(2);
  expect(early.last).toBe(
    "fail: note --unreachable follows a failed command, and the last command of the record passed",
  );
  expect(verify("browser", "click", "--role", "button", "--name", "No such button").code).toBe(1);
  const note = verify("browser", "note", "--unreachable", "The ladder has no such button");
  expect(note.code, note.lines.join("\n")).toBe(0);
  expect(note.last).toBe(`ok: recorded the unreachable path in ${join(relative, "session.txt")}`);
  expect(verify("browser", "close").code).toBe(0);
  const click = blockOf(recordLines(folder), "browser click");
  expect(click).toContainEqual(
    expect.stringMatching(/^The ARIA snapshot of http:\/\/127\.0\.0\.1:\d+\/rankings\/\S*:$/),
  );
  expect(click).toContainEqual(expect.stringContaining('heading "The Ladder"'));
  expect(click.at(-1)).toMatch(/^fail: click role button "No such button" failed$/);
  expect(click.filter((line) => line.startsWith("ok:"))).toEqual([]);
  expect(blockOf(recordLines(folder), "browser note")).toEqual([
    "$ bin/verify browser note --unreachable 'The ladder has no such button'",
    "unreachable: The ladder has no such button",
  ]);
});

test("an open with an unknown sub-feature id exits 2, lists the ids of its feature, and opens no session", () => {
  const folder = join(RECORD, "unknown");
  const run = verify(
    "browser",
    "open",
    "/rankings/",
    "--record",
    folder,
    "--feature",
    "ladder-wek",
    "--entry",
    "the route /rankings/",
  );
  expect(run.code).toBe(2);
  expect(run.lines).toContain(
    'fail: unknown sub-feature id "ladder-wek". The nearest id is "ladder-week" of power-rankings.md, with the ids ladder-open, ladder-week, ladder-details, ladder-menu.',
  );
  expect(run.last).toBe("next: bin/verify features");
  expect(existsSync(join(HOME, "browser.json"))).toBe(false);
  expect(existsSync(folder)).toBe(false);
});

test("--full writes a dark shot of the whole week 13 page at the desktop size", () => {
  const shot = join(RECORD, "full", "week-13.png");
  const open = verify("browser", "open", "/2026/week-13/", "--size", "desktop", "--theme", "dark");
  expect(open.code, open.lines.join("\n")).toBe(0);
  expect(open.last).toContain("in the dark theme");
  const run = verify("browser", "screenshot", "--full", "--path", shot);
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.last).toMatch(/^ok: wrote a 1280x\d+ shot of the whole page /);
  const png = readFileSync(shot);
  expect(png.readUInt32BE(16)).toBe(1280);
  expect(png.readUInt32BE(20)).toBeGreaterThan(800);
  expect(verify("browser", "close").code).toBe(0);
});

test("perf: the evidence of two site tests on one instance takes one build", () => {
  for (const id of ["AT-1", "AT-2"]) {
    const folder = join(RECORD, "perf", id);
    expect(
      verify(
        "browser",
        "open",
        "/rankings/",
        "--record",
        folder,
        "--feature",
        "ladder-open",
        "--entry",
        "the route /rankings/",
      ).code,
    ).toBe(0);
    expect(verify("browser", "expect", "--role", "heading", "--name", "The Ladder").code).toBe(0);
    expect(verify("browser", "close").code).toBe(0);
    expect(existsSync(join(folder, "session.txt"))).toBe(true);
  }
  expect(builds()).toBeLessThanOrEqual(1);
});

test("perf: three drives of one page on one instance take one build", () => {
  for (let drive = 0; drive < 3; drive += 1) {
    expect(verify("browser", "open", "/rankings/").code).toBe(0);
    expect(verify("browser", "expect", "--role", "heading", "--name", "The Ladder").code).toBe(0);
    expect(verify("browser", "close").code).toBe(0);
  }
  expect(builds()).toBeLessThanOrEqual(1);
});

const BUILD_LINE = /^build cpc: [\d.]+ s$/;

test("a smoke run on the green instance uses it, and drives each bullet of Power rankings at 390 and 1280", () => {
  const out = join(PROOF, "smoke-green");
  const run = verify("smoke", "--out", out, "Power rankings");
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.lines[0]).toMatch(
    /^smoke: uses the live instance of cpc at http:\/\/127\.0\.0\.1:\d+: Doctor passes 8 of 8 checks$/,
  );
  const log = readFileSync(join(out, "smoke.log"), "utf8").trim().split("\n");
  for (const size of ["390x660 webkit", "1280x800 chromium"])
    expect(log).toContain(`ok: Power rankings ${size}: Open the ladder at /rankings/`);
  expect(log.at(-1)).toBe("Smoke run: 1 feature, 1 passed, 0 failed");
  expect(run.last).toBe(`ok: the smoke run of 1 feature is green. See ${join(out, "smoke.log")}.`);
  expect(verify("doctor").code).toBe(0);
});

test("perf: a smoke run of Power rankings on a green instance starts 0 builds", () => {
  const before = builds();
  const run = verify("smoke", "--out", join(PROOF, "smoke-perf"), "Power rankings");
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.lines.filter((line) => BUILD_LINE.test(line))).toHaveLength(0);
  expect(builds()).toBe(before);
});

test("a smoke run with a red Doctor launches its own instance, stops it, and leaves the red one alone", () => {
  // The red instance names the live processes of the shared instance, with no export and no source of the build.
  const red = mkdtempSync(join(tmpdir(), "verify-red-"));
  try {
    copyFileSync(join(HOME, "instance.json"), join(red, "instance.json"));
    const before = readFileSync(join(red, "instance.json"), "utf8");
    const run = verifyAt(red, "smoke", "--out", join(PROOF, "smoke-red"), "Power rankings");
    expect(run.code, run.lines.join("\n")).toBe(0);
    expect(run.lines).toContain(
      "smoke: Doctor is red for cpc, so the run launches its own instance and leaves the live one alone",
    );
    expect(run.lines.filter((line) => BUILD_LINE.test(line))).toHaveLength(1);
    expect(run.lines).toContainEqual(expect.stringMatching(/^ok: the instance of cpc is stopped/));
    expect(run.last).toMatch(/^ok: the smoke run of 1 feature is green/);
    expect(readFileSync(join(red, "instance.json"), "utf8")).toBe(before);
    const { site, api } = instance();
    expect(alive(site.pid)).toBe(true);
    expect(groupAlive(api.pid)).toBe(true);
    expect(verifyAt(red, "doctor").code).toBe(1);
    expect(verify("doctor").code).toBe(0);
  } finally {
    rmSync(red, { recursive: true, force: true });
  }
});

test("the cleanup stops the site, the API, and the browser, frees each port, and keeps the proof", async () => {
  expect(verify("browser", "open", "/rankings/").code).toBe(0);
  const { site, api } = instance();
  const browser = session();
  const run = verify("cleanup");
  expect(run.code, run.lines.join("\n")).toBe(0);
  expect(run.lines.filter((line) => line.startsWith("stopped "))).toHaveLength(3);
  expect(run.lines.filter((line) => line.endsWith(": free"))).toHaveLength(3);
  for (const pid of [site.pid, browser.pid, browser.browserPid]) expect(alive(pid)).toBe(false);
  expect(groupAlive(api.pid)).toBe(false);
  for (const port of [site.port, api.port, browser.port]) expect(await portFree(port)).toBe(true);
  expect(existsSync(join(PROOF, "ladder.png"))).toBe(true);
  const doctor = verify("doctor");
  expect(doctor.code).toBe(2);
  expect(doctor.last).toBe("next: bin/verify launch");
});

test("perf: a launch of cpc with a warm cache is live in 10 s or less, and its cleanup frees it", () => {
  const launch = verify("launch", "--client", "cpc");
  expect(launch.code, launch.lines.join("\n")).toBe(0);
  const seconds = Number(launch.last.match(/^ok: cpc is live in ([\d.]+) s\./)?.[1]);
  expect(seconds).toBeLessThanOrEqual(10);
  expect(verify("cleanup").code).toBe(0);
});
