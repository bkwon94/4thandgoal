/** Tests of the session record: the header, the result and the state of each command, the unreachable line, and the ids. */
import { afterAll, describe, expect, it } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkMap } from "./map.mjs";
import { CliError, errorLines } from "./output.mjs";
import {
  addToRecord,
  addUnreachable,
  commandLine,
  recordFileOf,
  startRecord,
  subFeatureOf,
} from "./record.mjs";

const folders = [];
afterAll(() => {
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

function tempFolder() {
  const folder = mkdtempSync(join(tmpdir(), "verify-record-"));
  folders.push(folder);
  return folder;
}

const lines = (file) => readFileSync(file, "utf8").trimEnd().split("\n");

const OPEN =
  "bin/verify browser open /rankings/ --size phone --record proof --feature ladder-week --entry 'the route /rankings/'";

describe("the session record", () => {
  it("writes the command as the shell reads it, with bin/verify first", () => {
    expect(commandLine(["browser", "click", "--role", "tab", "--name", "Week 12"])).toBe(
      "bin/verify browser click --role tab --name 'Week 12'",
    );
  });

  it("starts with the open command, then the sub-feature id and the entry point", () => {
    const folder = tempFolder();
    const file = startRecord(folder, {
      command: OPEN,
      feature: { id: "ladder-week", file: "power-rankings.md", title: "Power rankings" },
      entry: "the route /rankings/",
    });
    expect(file).toBe(recordFileOf(folder));
    expect(lines(file)).toEqual([
      `$ ${OPEN}`,
      "feature: ladder-week of power-rankings.md (Power rankings)",
      "entry: the route /rankings/",
    ]);
  });

  it("adds the $ line, the result lines, and the state after the command", () => {
    const folder = tempFolder();
    const file = recordFileOf(folder);
    writeFileSync(file, "");
    addToRecord(file, {
      command: "bin/verify browser click --role tab --name 'Week 12'",
      lines: ['ok: clicked role tab "Week 12"'],
      state: {
        url: "http://127.0.0.1:51001/rankings/",
        snapshot: '- tab "Week 12" [selected]\n- heading "The Ladder" [level=2]',
      },
    });
    expect(lines(file)).toEqual([
      "$ bin/verify browser click --role tab --name 'Week 12'",
      'ok: clicked role tab "Week 12"',
      "state: the ARIA snapshot of http://127.0.0.1:51001/rankings/ after the command:",
      '  - tab "Week 12" [selected]',
      '  - heading "The Ladder" [level=2]',
    ]);
  });

  it("adds a result with no $ line when the command is already in the record", () => {
    const folder = tempFolder();
    const file = recordFileOf(folder);
    writeFileSync(file, "$ bin/verify browser open /\n");
    addToRecord(file, { lines: ["ok: opened /"] });
    expect(lines(file)).toEqual(["$ bin/verify browser open /", "ok: opened /"]);
  });

  it("writes the call log of a failed action under its error: line", () => {
    const folder = tempFolder();
    const file = recordFileOf(folder);
    const error = new Error(
      "locator.click: Timeout 3000ms exceeded.\nCall log:\n\x1b[2m  - <div></div> intercepts pointer events\x1b[22m\n",
    );
    addToRecord(file, {
      command: "bin/verify browser click --role button --name Skip",
      lines: [...errorLines(error), 'fail: click role button "Skip" failed'],
    });
    expect(lines(file)).toEqual([
      "$ bin/verify browser click --role button --name Skip",
      "error: locator.click: Timeout 3000ms exceeded.",
      "log:   - <div></div> intercepts pointer events",
      'fail: click role button "Skip" failed',
    ]);
  });

  it("adds the unreachable line after a failed command", () => {
    const folder = tempFolder();
    const file = recordFileOf(folder);
    writeFileSync(
      file,
      "$ bin/verify browser click --role button --name 'Grade the Trade'\nerror: timeout\nfail: click failed\n",
    );
    addUnreachable(
      file,
      "bin/verify browser note --unreachable 'Trades are closed in cpc'",
      "Trades are closed in cpc",
    );
    expect(lines(file).slice(-2)).toEqual([
      "$ bin/verify browser note --unreachable 'Trades are closed in cpc'",
      "unreachable: Trades are closed in cpc",
    ]);
  });

  it("stops the unreachable line with exit 2 when the last command passed", () => {
    const folder = tempFolder();
    const file = recordFileOf(folder);
    writeFileSync(file, "$ bin/verify browser open /\nok: opened /\n");
    let stop;
    try {
      addUnreachable(file, "bin/verify browser note --unreachable x", "x");
    } catch (error) {
      stop = error;
    }
    expect(stop).toBeInstanceOf(CliError);
    expect(stop.code).toBe(2);
    expect(stop.message).toBe(
      "note --unreachable follows a failed command, and the last command of the record passed",
    );
    expect(lines(file)).toEqual(["$ bin/verify browser open /", "ok: opened /"]);
  });
});

describe("the sub-feature id", () => {
  const { features } = checkMap();

  it("finds the feature of a sub-feature id of the real map", () => {
    expect(subFeatureOf(features, "ladder-week")).toEqual({
      id: "ladder-week",
      file: "power-rankings.md",
      title: "Power rankings",
    });
  });

  it("stops an unknown id with exit 2, and lists the ids of the feature of the nearest id", () => {
    let stop;
    try {
      subFeatureOf(features, "ladder-wek");
    } catch (error) {
      stop = error;
    }
    expect(stop.code).toBe(2);
    expect(stop.message).toBe(
      'unknown sub-feature id "ladder-wek". The nearest id is "ladder-week" of power-rankings.md, with the ids ladder-open, ladder-week, ladder-details, ladder-menu.',
    );
    expect(stop.next).toBe("bin/verify features");
  });
});
