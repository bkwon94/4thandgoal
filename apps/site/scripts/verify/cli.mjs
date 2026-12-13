/**
 * The main of the CLI verify: it parses one call, prints the help, or runs the handler of the command. Each command ends
 * with a line that starts with ok: or fail:. A usage error or a missing precondition exits 2.
 */
import { helpLines, parseCommand } from "./commands.mjs";
import { homeOf } from "./instance.mjs";
import { CliError, failLines } from "./output.mjs";

export * from "./commands.mjs";

const HANDLERS = {
  launch: async () => (await import("./launch.mjs")).launchCommand,
  doctor: async () => (await import("./doctor.mjs")).doctorCommand,
  browser: async () => (await import("./browser.mjs")).browserCommand,
  run: async () => (await import("./run.mjs")).runCommand,
  cleanup: async () => (await import("./cleanup.mjs")).cleanupCommand,
  "season-root": async () => (await import("./season-state.mjs")).seasonRootCommand,
  map: async () => (await import("./map-command.mjs")).mapCommand,
  features: async () => (await import("./map-command.mjs")).featuresCommand,
  pick: async () => (await import("./smoke-command.mjs")).pickCommand,
  smoke: async () => (await import("./smoke-command.mjs")).smokeCommand,
  "property-run": async () => (await import("./property-run.mjs")).propertyRunCommand,
};

/* Runs one call of the CLI, and gives its exit code. */
export async function main(
  argv,
  { home = homeOf(), cwd = process.cwd(), write = (line) => console.log(line) } = {},
) {
  try {
    const parsed = parseCommand(argv);
    if (parsed.help || parsed.command === "help") {
      const [command, action] = parsed.help ? [parsed.command, parsed.action] : parsed.positionals;
      for (const line of helpLines(command, action)) write(line);
      return 0;
    }
    const handler = await HANDLERS[parsed.command]();
    return await handler(parsed, { home, cwd, write, argv });
  } catch (error) {
    const stop = error instanceof CliError ? error : new CliError(1, error.message.split("\n")[0]);
    for (const line of failLines(stop)) write(line);
    return stop.code;
  }
}
