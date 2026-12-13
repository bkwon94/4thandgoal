/** The command browser: it opens a browser session, sends one action to it, or closes it. */
import { spawn } from "node:child_process";
import { closeSync, existsSync, openSync, readFileSync, rmSync } from "node:fs";
import { request } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { needInstance, pathsOf, readSession } from "./instance.mjs";
import { checkMap } from "./map.mjs";
import { CliError, shownPath } from "./output.mjs";
import {
  addToRecord,
  addUnreachable,
  commandLine,
  RECORD_FILE,
  startRecord,
  subFeatureOf,
} from "./record.mjs";
import { isAlive, pause } from "./processes.mjs";

const DAEMON = fileURLToPath(new URL("./browser-daemon.mjs", import.meta.url));
const OPEN_MS = 60_000;
const DEFAULT_BROWSER = {
  phone: "webkit",
  tablet: "webkit",
  "tablet-wide": "webkit",
  desktop: "chromium",
};

/* The actions that change the page. A recorded session adds the ARIA snapshot of the page after each one. */
const PAGE_ACTIONS = ["click", "fill", "press", "scroll", "reload"];

/* Sends one action to the session, and gives its reply. */
export function send(session, message, timeout = 30_000) {
  return new Promise((done, failed) => {
    const call = request(
      { host: "127.0.0.1", port: session.port, method: "POST", path: "/", timeout },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () => done(JSON.parse(body)));
      },
    );
    call.on("timeout", () =>
      call.destroy(new Error(`the session gave no answer in ${timeout} ms`)),
    );
    call.on("error", failed);
    call.end(JSON.stringify(message));
  });
}

/* The open session, or null. A session file of a dead process counts as no session. */
export function liveSession(home) {
  const session = readSession(home);
  return session && isAlive(session.pid) ? session : null;
}

/* The ARIA snapshot of the page of the session, as the record shows the state after a command. */
async function stateOf(session) {
  const reply = await send(session, { action: "snapshot", flags: {} });
  if (reply.code !== 0) return null;
  const url = /^ok: the ARIA snapshot of (\S+) has/.exec(reply.lines.at(-1))?.[1] ?? session.url;
  return { url, snapshot: reply.lines.slice(0, -1).join("\n") };
}

async function open({ positionals, flags }, { home, cwd, write, argv }, instance) {
  const live = liveSession(home);
  if (live)
    throw new CliError(2, `a browser session is open at ${live.url}`, {
      next: "bin/verify browser close",
    });
  const feature = flags.record ? subFeatureOf(checkMap().features, flags.feature) : null;
  const record = feature
    ? startRecord(resolve(cwd, flags.record), {
        command: commandLine(argv),
        feature,
        entry: flags.entry,
      })
    : null;
  const shownRecord = record ? shownPath(flags.record, RECORD_FILE) : null;
  try {
    return await openSession(
      { positionals, flags },
      { home, write, record, shownRecord },
      instance,
    );
  } catch (error) {
    if (record && error instanceof CliError)
      addToRecord(record, { lines: [`fail: ${error.message}`] });
    throw error;
  }
}

async function openSession({ positionals, flags }, { home, write, record, shownRecord }, instance) {
  const paths = pathsOf(home);
  rmSync(paths.session, { force: true });
  rmSync(paths.sessionError, { force: true });
  const size = flags.size ?? "phone";
  const browser = flags.browser ?? DEFAULT_BROWSER[size];
  const theme = flags.theme ?? "light";
  const url = `${instance.site.url}${positionals[0]}`;
  const fd = openSync(paths.browserLog, "w");
  const child = spawn(
    process.execPath,
    [
      ...process.execArgv,
      DAEMON,
      JSON.stringify({ home, url, size, browser, theme, record, shownRecord }),
    ],
    {
      detached: true,
      stdio: ["ignore", fd, fd],
    },
  );
  closeSync(fd);
  child.unref();
  for (const start = Date.now(); Date.now() - start < OPEN_MS; await pause(100)) {
    const session = readSession(home);
    if (session?.pid === child.pid) {
      const line = `ok: opened ${url} ("${session.title}") in ${browser} at ${session.viewport} in the ${theme} theme; session pid ${session.pid}`;
      if (record) {
        addToRecord(record, { lines: [line], state: await stateOf(session) });
        write(`recorded: ${shownRecord}`);
      }
      write(line);
      return 0;
    }
    if (existsSync(paths.sessionError) || !isAlive(child.pid)) {
      const cause = existsSync(paths.sessionError)
        ? readFileSync(paths.sessionError, "utf8").trim()
        : `the session exited. See ${paths.browserLog}.`;
      throw new CliError(1, `the open of ${url} failed: ${cause}`);
    }
  }
  process.kill(child.pid, "SIGTERM");
  throw new CliError(
    1,
    `the session did not open ${url} in ${OPEN_MS} ms. See ${paths.browserLog}.`,
  );
}

/* The command note: one unreachable: line in the record of the session, after a failed command. */
function note({ flags }, { write, argv }, session) {
  if (!session.record)
    throw new CliError(2, "the browser session has no record", {
      next: "bin/verify browser open <route> --record <folder> --feature <sub-feature id> --entry <entry point>",
    });
  addUnreachable(session.record, commandLine(argv), flags.unreachable);
  write(`unreachable: ${flags.unreachable}`);
  write(`ok: recorded the unreachable path in ${session.shownRecord}`);
  return 0;
}

export async function browserCommand(parsed, context) {
  const { home, cwd, write, argv } = context;
  const instance = needInstance(home);
  if (parsed.action === "open") return open(parsed, context, instance);
  const session = liveSession(home);
  if (!session)
    throw new CliError(2, "no browser session is open", {
      next: "bin/verify browser open <route>",
    });
  if (parsed.action === "note") return note(parsed, context, session);
  const flags = { ...parsed.flags };
  if (flags.path) flags.file = resolve(cwd, flags.path);
  const reply = await send(
    session,
    { action: parsed.action, flags },
    30_000 + Number(flags.wait ?? 0) * 1000,
  );
  for (const line of reply.lines) write(line);
  if (session.record) {
    const changed = reply.code === 0 && PAGE_ACTIONS.includes(parsed.action);
    addToRecord(session.record, {
      command: commandLine(argv),
      lines: reply.lines,
      state: changed ? await stateOf(session) : null,
    });
  }
  return reply.code;
}
