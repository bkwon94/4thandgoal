/**
 * The command cleanup: it stops only what the CLI started, the browser session, the site server, and the API, by the
 * pids of the instance folder. It checks each port, and removes the files of the instance. It never removes a proof file.
 */
import { rmSync } from "node:fs";
import { join } from "node:path";
import { send } from "./browser.mjs";
import { pathsOf, readInstance, readSession } from "./instance.mjs";
import { CliError } from "./output.mjs";
import { isAlive, isPortFree, pause, stopProcess } from "./processes.mjs";

const CLOSE_MS = 5000;

async function stopSession(session) {
  if (isAlive(session.pid)) {
    await send(session, { action: "close", flags: {} }, CLOSE_MS).catch(() => undefined);
    for (const start = Date.now(); isAlive(session.pid) && Date.now() - start < CLOSE_MS;)
      await pause(50);
  }
  const daemon = await stopProcess(session.pid);
  const browser = await stopProcess(session.browserPid);
  return `stopped browser: session pid ${session.pid}${daemon ? " (killed)" : ""} and ${session.browser} pid ${session.browserPid}${browser ? " (killed)" : ""}`;
}

async function stopLine(name, pid, group) {
  return (await stopProcess(pid, { group }))
    ? `stopped ${name}: ${group ? "process group" : "pid"} ${pid}`
    : `stopped ${name}: ${group ? "process group" : "pid"} ${pid} was not running`;
}

export async function cleanupCommand(_, { home, write }) {
  const paths = pathsOf(home);
  let instance = null;
  try {
    instance = readInstance(home);
  } catch (error) {
    write(`removed ${paths.instance}: ${error.message}`);
  }
  const session = readSession(home);
  if (!instance && !session) {
    rmSync(paths.instance, { force: true });
    write("ok: no instance and no browser session to stop");
    return 0;
  }
  const ports = [];
  if (session) {
    write(await stopSession(session));
    ports.push([session.port, "browser session"]);
  }
  if (instance) {
    write(await stopLine("site", instance.site.pid, false));
    write(await stopLine("API", instance.api.pid, true));
    ports.push([instance.site.port, "site"], [instance.api.port, "API"]);
    if (instance.season) {
      rmSync(instance.season.root, { recursive: true, force: true });
      write(
        `removed the root of the season state ${instance.season.state}: ${instance.season.root}`,
      );
    }
  }
  for (const file of [
    paths.instance,
    paths.session,
    paths.sessionError,
    paths.source,
    join(home, "api.pid"),
  ])
    rmSync(file, { force: true });
  rmSync(paths.out, { recursive: true, force: true });
  const held = [];
  for (const [port, name] of ports) {
    const free = await isPortFree(port);
    if (!free) held.push(port);
    write(`port ${port} (${name}): ${free ? "free" : "still held"}`);
  }
  if (held.length > 0) throw new CliError(1, `port ${held.join(", ")} is still held`);
  write(
    `ok: the instance${instance ? ` of ${instance.client}` : ""} is stopped, and each proof file stays`,
  );
  return 0;
}
