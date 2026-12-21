import { afterAll, describe, expect, it } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COMMANDS, helpLines, main, parseCommand } from "./cli.mjs";
import { writeInstance } from "./instance.mjs";
import { editDistance, errorLines, failLines, nearest, CliError } from "./output.mjs";

const CLICK_TIMEOUT = [
  "locator.click: Timeout 3000ms exceeded.",
  "Call log:",
  "\x1b[2m  - waiting for getByRole('button', { name: 'Skip', exact: true }).first()\x1b[22m",
  "\x1b[2m    - locator resolved to <button>Skip</button>\x1b[22m",
  "\x1b[2m  - attempting click action\x1b[22m",
  "\x1b[2m    2 × waiting for element to be visible, enabled and stable\x1b[22m",
  "\x1b[2m      - <div></div> intercepts pointer events\x1b[22m",
  "",
].join("\n");

const CLICK_LOG = [
  "error: locator.click: Timeout 3000ms exceeded.",
  "log:   - waiting for getByRole('button', { name: 'Skip', exact: true }).first()",
  "log:     - locator resolved to <button>Skip</button>",
  "log:   - attempting click action",
  "log:     2 × waiting for element to be visible, enabled and stable",
  "log:       - <div></div> intercepts pointer events",
];

const homes = [];
afterAll(() => {
  for (const home of homes) rmSync(home, { recursive: true, force: true });
});

function tempHome() {
  const home = mkdtempSync(join(tmpdir(), "verify-cli-"));
  homes.push(home);
  return home;
}

function stopOf(argv) {
  try {
    parseCommand(argv);
  } catch (error) {
    return error;
  }
  throw new Error(`${argv.join(" ")} did not stop`);
}

async function cli(argv, home = tempHome(), cwd = home) {
  const lines = [];
  const code = await main(argv, { home, cwd, write: (line) => lines.push(line) });
  return { code, lines, last: lines.at(-1) };
}

describe("the argument parse", () => {
  it("reads a flag with its value, in both forms", () => {
    expect(parseCommand(["launch", "--client", "norcal"]).flags).toEqual({ client: "norcal" });
    expect(parseCommand(["launch", "--client=norcal"]).flags).toEqual({ client: "norcal" });
  });

  it("reads the season state of a launch and of season-root, and stops on an unknown state", () => {
    expect(parseCommand(["launch", "--season-state", "two-seasons"]).flags).toEqual({
      "season-state": "two-seasons",
    });
    expect(parseCommand(["season-root", "--state", "past-season"]).flags).toEqual({
      state: "past-season",
    });
    expect(stopOf(["season-root"]).message).toBe("season-root needs --state");
    expect(stopOf(["launch", "--season-state", "two-season"]).message).toBe(
      '--season-state takes table-only, two-seasons, past-season, playoff-15, playoff-16, or playoff-17, not "two-season". The nearest is "two-seasons".',
    );
  });

  it("reads a browser action, its route, and its flags", () => {
    const parsed = parseCommand(["browser", "open", "/rankings/", "--size", "phone"]);
    expect(parsed).toMatchObject({
      command: "browser",
      action: "open",
      positionals: ["/rankings/"],
    });
    expect(parsed.flags).toEqual({ size: "phone" });
  });

  it("reads a switch with no value", () => {
    const parsed = parseCommand([
      "browser",
      "expect",
      "--role",
      "textbox",
      "--name",
      "League passphrase",
      "--focused",
    ]);
    expect(parsed.flags).toEqual({ role: "textbox", name: "League passphrase", focused: true });
  });

  it("keeps each word after -- of run as the command, flags too", () => {
    const parsed = parseCommand([
      "run",
      "--out",
      "evidence/help",
      "--",
      "make",
      "-C",
      "apps/pipeline",
      "--help",
    ]);
    expect(parsed.flags).toEqual({ out: "evidence/help" });
    expect(parsed.rest).toEqual(["make", "-C", "apps/pipeline", "--help"]);
    expect(parsed.help).toBe(false);
  });

  it("sees --help before -- as a call for help", () => {
    expect(parseCommand(["browser", "click", "--help"])).toMatchObject({
      action: "click",
      help: true,
    });
  });
});

describe("the nearest-name message", () => {
  it("names the nearest command and the usage line for an unknown command, with exit 2", () => {
    const error = stopOf(["brwser", "open", "/"]);
    expect(error).toBeInstanceOf(CliError);
    expect(error.code).toBe(2);
    expect(error.message).toBe('unknown command "brwser". The nearest command is "browser".');
    expect(error.usage).toStartWith("Usage: bin/verify <command>");
    expect(error.next).toBe("bin/verify browser --help");
  });

  it("names the nearest action of browser", () => {
    const error = stopOf(["browser", "clik", "--role", "tab"]);
    expect(error.message).toBe('unknown action "clik". The nearest action is "click".');
    expect(error.usage).toStartWith("Usage: bin/verify browser click");
  });

  it("names the nearest flag of the command for an unknown flag", () => {
    const error = stopOf(["browser", "click", "--role", "button", "--nmae", "Skip"]);
    expect(error.code).toBe(2);
    expect(error.message).toBe('unknown flag "--nmae". The nearest flag is "--name".');
  });

  it("stops on a flag with no value, a missing route, a missing handle, and a name with no role", () => {
    expect(stopOf(["launch", "--client"]).message).toBe('the flag "--client" needs a value');
    expect(stopOf(["browser", "open"]).message).toBe(
      "browser open needs a route that starts with /",
    );
    expect(stopOf(["browser", "click"]).message).toBe(
      "browser click needs --role, --text, or --selector",
    );
    expect(stopOf(["browser", "click", "--name", "Skip"]).message).toBe("--name needs --role");
    expect(stopOf(["browser", "open", "/", "--size", "watch"]).message).toBe(
      '--size takes phone, tablet, tablet-wide, or desktop, not "watch". The nearest is "phone".',
    );
    expect(stopOf(["run", "--out", "x"]).message).toBe("run needs a command after --");
  });

  it("reads --at of click as two shares of the element box, and --hold as seconds", () => {
    expect(
      parseCommand(["browser", "click", "--selector", ".stage", "--at", "0.8,0.5", "--hold", "8"])
        .flags,
    ).toEqual({ selector: ".stage", at: "0.8,0.5", hold: "8" });
    expect(stopOf(["browser", "click", "--selector", ".stage", "--at", "80,50"]).message).toBe(
      '--at takes two shares from 0 to 1, such as 0.8,0.5, not "80,50"',
    );
    expect(stopOf(["browser", "click", "--selector", ".stage", "--hold", "1.5"]).message).toBe(
      '--hold takes a whole count of seconds, not "1.5"',
    );
  });

  it("takes --rest on a shot, so the shot waits for the animations to end", () => {
    expect(parseCommand(["browser", "screenshot", "--path", "a.png", "--rest"]).flags).toEqual({
      path: "a.png",
      rest: true,
    });
  });

  it("lists the JavaScript of the page with no flag", () => {
    expect(parseCommand(["browser", "network"])).toMatchObject({ action: "network", flags: {} });
    expect(stopOf(["browser", "network", "--size", "phone"]).message).toBe(
      'unknown flag "--size". This command takes no flag.',
    );
  });

  it("reads one CSS property of the element of the handle", () => {
    expect(
      parseCommand(["browser", "read", "--selector", ".bar", "--property", "transform"]).flags,
    ).toEqual({ selector: ".bar", property: "transform" });
    expect(stopOf(["browser", "read", "--selector", ".bar"]).message).toBe(
      "browser read needs --property",
    );
    expect(stopOf(["browser", "read", "--property", "transform"]).message).toBe(
      "browser read needs --role, --text, or --selector",
    );
  });

  it("reads --wait of expect as seconds, and stops on a value that is no whole count", () => {
    expect(parseCommand(["browser", "expect", "--text", "Checked", "--wait", "120"]).flags).toEqual(
      {
        text: "Checked",
        wait: "120",
      },
    );
    expect(stopOf(["browser", "expect", "--text", "Checked", "--wait", "soon"]).message).toBe(
      '--wait takes a whole count of seconds, not "soon"',
    );
  });

  it("reads the feature of map drive, and names the nearest action of map", () => {
    expect(parseCommand(["map", "drive", "power-rankings", "--out", "proof"])).toMatchObject({
      command: "map",
      action: "drive",
      positionals: ["power-rankings"],
      flags: { out: "proof" },
    });
    expect(stopOf(["map", "drive", "--out", "proof"]).message).toBe("map drive needs a feature");
    expect(stopOf(["map", "drive", "power-rankings"]).message).toBe("map drive needs --out");
    const error = stopOf(["map", "chek"]);
    expect(error.message).toBe('unknown action "chek". The nearest action is "check".');
    expect(error.next).toBe("bin/verify map check --help");
  });

  it("reads the record, the theme, the note, and the full shot of a browser session", () => {
    expect(
      parseCommand([
        "browser",
        "open",
        "/rankings/",
        "--theme",
        "dark",
        "--record",
        "proof",
        "--feature",
        "ladder-week",
        "--entry",
        "the route /rankings/",
      ]).flags,
    ).toEqual({
      theme: "dark",
      record: "proof",
      feature: "ladder-week",
      entry: "the route /rankings/",
    });
    expect(parseCommand(["browser", "screenshot", "--full", "--path", "a.png"]).flags).toEqual({
      full: true,
      path: "a.png",
    });
    expect(
      parseCommand(["browser", "note", "--unreachable", "Trades are closed in cpc"]).flags,
    ).toEqual({ unreachable: "Trades are closed in cpc" });
  });

  it("reads the storage key with or with no value, and a reload with no flag", () => {
    expect(parseCommand(["browser", "storage", "--key", "cpc.your-team"]).flags).toEqual({
      key: "cpc.your-team",
    });
    expect(
      parseCommand(["browser", "storage", "--key", "cpc.your-team", "--value", "1"]).flags,
    ).toEqual({ key: "cpc.your-team", value: "1" });
    expect(parseCommand(["browser", "reload"]).flags).toEqual({});
    expect(stopOf(["browser", "storage"]).message).toBe("browser storage needs --key");
  });

  it("stops a record with no sub-feature id or no entry point, and a theme that is not light or dark", () => {
    expect(stopOf(["browser", "open", "/", "--record", "proof"]).message).toBe(
      "browser open takes --record, --feature, and --entry together, and it has no --feature and no --entry",
    );
    expect(stopOf(["browser", "open", "/", "--feature", "ladder-week"]).message).toBe(
      "browser open takes --record, --feature, and --entry together, and it has no --record and no --entry",
    );
    expect(stopOf(["browser", "open", "/", "--theme", "blue"]).code).toBe(2);
    expect(stopOf(["browser", "note"]).message).toBe("browser note needs --unreachable");
  });

  it("gives the edit distance and the nearest name", () => {
    expect(editDistance("brwser", "browser")).toBe(1);
    expect(nearest("doctr", Object.keys(COMMANDS))).toBe("doctor");
  });

  it("ends a stop of exit 2 with the next: line, and a failure of exit 1 with the fail: line", () => {
    expect(
      failLines(new CliError(2, "no instance is live", { next: "bin/verify launch" })),
    ).toEqual(["fail: no instance is live", "next: bin/verify launch"]);
    expect(failLines(new CliError(1, "3 checks fail", { next: "bin/verify cleanup" }))).toEqual([
      "next: bin/verify cleanup",
      "fail: 3 checks fail",
    ]);
  });
});

describe("the help", () => {
  it("gives each command and each browser action a usage line and one real example", () => {
    const topics = Object.entries(COMMANDS).flatMap(([command, spec]) => [
      [command],
      ...Object.keys(spec.actions ?? {}).map((action) => [command, action]),
    ]);
    expect(topics.length).toBeGreaterThan(10);
    for (const topic of topics) {
      const lines = helpLines(...topic);
      expect(lines[0]).toStartWith(`Usage: bin/verify ${topic.join(" ")}`);
      expect(lines.some((line) => /^Example: bin\/verify \S/.test(line))).toBe(true);
      expect(lines.at(-1)).toStartWith("ok:");
    }
  });

  it("answers --help with exit 0 and help with exit 0", async () => {
    const flag = await cli(["browser", "click", "--help"]);
    expect(flag.code).toBe(0);
    expect(flag.lines[0]).toStartWith("Usage: bin/verify browser click");
    expect((await cli(["help", "run"])).lines[0]).toStartWith("Usage: bin/verify run");
  });
});

describe("the main of the CLI", () => {
  it("exits 2 on a misspelled command, and names browser", async () => {
    const result = await cli(["brwser", "open", "/"]);
    expect(result.code).toBe(2);
    expect(result.lines.join("\n")).toContain('The nearest command is "browser"');
  });

  it("exits 2 for doctor with no instance, and names the launch on the last line", async () => {
    const result = await cli(["doctor"]);
    expect(result.code).toBe(2);
    expect(result.last).toBe("next: bin/verify launch");
  });

  it("exits 2 for a browser action with no session, and names the open on the last line", async () => {
    const home = tempHome();
    writeInstance(home, {
      client: "cpc",
      league: "Cornerstone Fantasy Football League",
      launchedAt: "2026-12-11T14:00:00.000Z",
      site: { url: "http://127.0.0.1:51001", port: 51001, pid: 4101 },
      api: { url: "http://127.0.0.1:51002", port: 51002, pid: 4102 },
    });
    const result = await cli(["browser", "expect", "--role", "dialog"], home);
    expect(result.code).toBe(2);
    expect(result.last).toBe("next: bin/verify browser open <route>");
  });

  it("exits 2 for an open with an unknown sub-feature id, lists the ids of its feature, and opens no session", async () => {
    const home = tempHome();
    writeInstance(home, {
      client: "cpc",
      league: "Cornerstone Fantasy Football League",
      launchedAt: "2026-12-11T14:00:00.000Z",
      site: { url: "http://127.0.0.1:51001", port: 51001, pid: 4101 },
      api: { url: "http://127.0.0.1:51002", port: 51002, pid: 4102 },
    });
    const argv = ["browser", "open", "/rankings/", "--record", "proof", "--feature", "ladder-wek"];
    const result = await cli([...argv, "--entry", "the route /rankings/"], home);
    expect(result.code).toBe(2);
    expect(result.lines.join("\n")).toContain(
      "with the ids ladder-open, ladder-week, ladder-details, ladder-menu",
    );
    expect(result.last).toBe("next: bin/verify features");
    expect(existsSync(join(home, "browser.json"))).toBe(false);
    expect(existsSync(join(home, "proof"))).toBe(false);
  });

  it("records a command with its stdout, its stderr, and its exit code", async () => {
    const home = tempHome();
    const result = await cli(
      ["run", "--out", "rec", "--", "sh", "-c", "echo out; echo err >&2; exit 3"],
      home,
    );
    expect(result.code).toBe(1);
    expect(result.last).toBe(
      "fail: sh -c 'echo out; echo err >&2; exit 3' exited 3; wrote rec/output.txt",
    );
    const text = readFileSync(join(home, "rec", "output.txt"), "utf8");
    expect(text).toBe(
      "$ sh -c 'echo out; echo err >&2; exit 3'\n--- stdout\nout\n--- stderr\nerr\nexit code: 3\n",
    );
  });

  it("records a green command with exit 0", async () => {
    const home = tempHome();
    const out = join(home, "ok");
    const result = await cli(["run", "--out", out, "--", "echo", "page-json"], home);
    expect(result.code).toBe(0);
    expect(result.last).toBe(`ok: echo page-json exited 0; wrote ${join(out, "output.txt")}`);
    expect(readFileSync(join(home, "ok", "output.txt"), "utf8")).toEndWith(
      "page-json\n--- stderr\nexit code: 0\n",
    );
  });

  it("records a command that cannot start as exit code 127", async () => {
    const home = tempHome();
    const result = await cli(["run", "--out", "gone", "--", "no-such-command-of-verify"], home);
    expect(result.code).toBe(1);
    expect(readFileSync(join(home, "gone", "output.txt"), "utf8")).toEndWith("exit code: 127\n");
  });
});

describe("the error of a failed browser action", () => {
  it("prints each line of the Playwright call log as a log: line with no color code", () => {
    expect(errorLines(new Error(CLICK_TIMEOUT))).toEqual(CLICK_LOG);
  });

  it("prints only the error: line for an error with no call log", () => {
    expect(errorLines(new Error("unknown action hover"))).toEqual(["error: unknown action hover"]);
  });
});
