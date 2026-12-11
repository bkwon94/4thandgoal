/**
 * The session record of a browser session that opens with --record: session.txt in the record folder. It holds the open
 * command, the sub-feature id, and the entry point, then each later command with its $ line, its result lines, and the
 * ARIA snapshot of the page after it. A Judge with no build context reads it with the proof files beside it.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CliError, nearest, shellWord } from "./output.mjs";

export const RECORD_FILE = "session.txt";
export const recordFileOf = (folder) => join(folder, RECORD_FILE);

/* The command of one call as the shell reads it, with bin/verify first. */
export const commandLine = (argv) => ["bin/verify", ...argv.map(shellWord)].join(" ");

const append = (file, lines) => appendFileSync(file, `${lines.join("\n")}\n`);

/* The sub-feature id with its feature file and title. An unknown id stops with the ids of the feature of the nearest id. */
export function subFeatureOf(features, id) {
  const owner = features.find((feature) => feature.ids.includes(id));
  if (owner) return { id, file: owner.file, title: owner.title };
  const near = nearest(
    id,
    features.flatMap((feature) => feature.ids),
  );
  const feature = features.find((each) => each.ids.includes(near));
  throw new CliError(
    2,
    `unknown sub-feature id "${id}". The nearest id is "${near}" of ${feature.file}, with the ids ${feature.ids.join(", ")}.`,
    { next: "bin/verify features" },
  );
}

/* Starts the record of a session in the folder, with the open command, the sub-feature id, and the entry point. */
export function startRecord(folder, { command, feature, entry }) {
  mkdirSync(folder, { recursive: true });
  const file = recordFileOf(folder);
  writeFileSync(file, "");
  append(file, [
    `$ ${command}`,
    `feature: ${feature.id} of ${feature.file} (${feature.title})`,
    `entry: ${entry}`,
  ]);
  return file;
}

/* Adds one command to the record: its $ line, its result lines, and the ARIA snapshot of the page after it. */
export function addToRecord(file, { command, lines, state }) {
  const shown = state
    ? [
        `state: the ARIA snapshot of ${state.url} after the command:`,
        ...state.snapshot.split("\n").map((line) => `  ${line}`),
      ]
    : [];
  append(file, [...(command ? [`$ ${command}`] : []), ...lines, ...shown]);
}

/* Adds the unmet precondition of a path that the data cannot reach. It follows a failed command only. */
export function addUnreachable(file, command, reason) {
  const last = existsSync(file) ? readFileSync(file, "utf8").trimEnd().split("\n").at(-1) : "";
  if (!last?.startsWith("fail:"))
    throw new CliError(
      2,
      "note --unreachable follows a failed command, and the last command of the record passed",
    );
  append(file, [`$ ${command}`, `unreachable: ${reason}`]);
}
