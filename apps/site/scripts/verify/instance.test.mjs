/** Tests of the instance file of the CLI verify, in a temp instance folder. */
import { afterAll, describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CliError } from "./output.mjs";
import {
  instanceProblems,
  needInstance,
  pathsOf,
  readInstance,
  writeInstance,
} from "./instance.mjs";

const homes = [];
afterAll(() => {
  for (const home of homes) rmSync(home, { recursive: true, force: true });
});

function tempHome() {
  const home = mkdtempSync(join(tmpdir(), "verify-home-"));
  homes.push(home);
  return home;
}

const INSTANCE = {
  client: "cpc",
  league: "Cornerstone Fantasy Football League",
  launchedAt: "2026-12-11T14:00:00.000Z",
  site: { url: "http://127.0.0.1:51001", port: 51001, pid: 4101 },
  api: { url: "http://127.0.0.1:51002", port: 51002, pid: 4102 },
};

function stopOf(run) {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("the call did not stop");
}

describe("the instance file", () => {
  it("reads back the instance that the launch wrote", () => {
    const home = tempHome();
    writeInstance(home, INSTANCE);
    expect(readInstance(home)).toEqual(INSTANCE);
  });

  it("reads no instance in an empty folder, and the need of one names the launch", () => {
    const home = tempHome();
    expect(readInstance(home)).toBeNull();
    const error = stopOf(() => needInstance(home));
    expect(error).toBeInstanceOf(CliError);
    expect(error.code).toBe(2);
    expect(error.next).toBe("bin/verify launch");
  });

  it("stops on a file that is not JSON, and names the cleanup", () => {
    const home = tempHome();
    writeFileSync(pathsOf(home).instance, "{ half");
    const error = stopOf(() => readInstance(home));
    expect(error.code).toBe(2);
    expect(error.message).toContain("not JSON");
    expect(error.next).toBe("bin/verify cleanup");
  });

  it("names each broken key of an instance", () => {
    expect(instanceProblems(INSTANCE)).toEqual([]);
    const broken = {
      ...INSTANCE,
      client: "",
      site: { ...INSTANCE.site, url: "site", pid: 0 },
      api: null,
    };
    expect(instanceProblems(broken)).toEqual([
      '"client" is not a text',
      '"site.url" is not a URL',
      '"site.pid" is not a number',
      '"api" is not an object',
    ]);
  });

  it("refuses to write a broken instance", () => {
    expect(() => writeInstance(tempHome(), { ...INSTANCE, league: 7 })).toThrow(
      '"league" is not a text',
    );
  });
});
