import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COMMANDS } from "../apps/site/scripts/verify/commands.mjs";

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROPERTIES = "apps/site/properties/spec.ts";
const NO_NAME =
  "the check cell names no check in backticks. Fix: name the script, the lint rule, the bin/verify command, or the property.";
const HEADING = "## Rules and their checks";

function rows(text) {
  const lines = text.split("\n");
  const start = lines.indexOf(HEADING);
  const found = [];
  for (let index = start + 1; index < lines.length && !lines[index].startsWith("## "); index++) {
    const line = lines[index];
    if (!line.startsWith("|") || /^\|\s*(Rule|-+)\s*\|/.test(line)) continue;
    found.push({ line: index + 1, check: line.split("|").at(-2) });
  }
  return found;
}

function npmPluginHas(plugin, rule) {
  const { jsPlugins = [] } = JSON.parse(readFileSync(join(ROOT, ".oxlintrc.json"), "utf8"));
  const entry = jsPlugins.find((item) => typeof item === "object" && item.name === plugin);
  if (!entry || !existsSync(join(ROOT, entry.specifier))) return false;
  return readFileSync(join(ROOT, entry.specifier), "utf8").includes(`"${rule}":`);
}

function isVerifyCommand(name) {
  const [, command, action] = name.split(/\s+/);
  const spec = COMMANDS[command];
  if (!spec) return false;
  return !spec.actions || action === undefined || action in spec.actions;
}

const KINDS = [
  {
    kind: "bin/verify command",
    matches: (name) => name.startsWith("bin/verify "),
    exists: (name) => existsSync(join(ROOT, "bin/verify")) && isVerifyCommand(name),
  },
  {
    kind: "lint rule",
    matches: (name) => /^[a-z]+\/[a-z0-9-]+$/.test(name),
    exists: (name) => {
      const [plugin, rule] = name.split("/");
      return (
        existsSync(join(ROOT, "packages", plugin, "lint/rules", `${rule}.mjs`)) ||
        npmPluginHas(plugin, rule)
      );
    },
  },
  {
    kind: "property",
    matches: (name) => /^[a-z][A-Za-z0-9]*$/.test(name),
    exists: (name) =>
      new RegExp(`^export const ${name} =`, "m").test(readFileSync(join(ROOT, PROPERTIES), "utf8")),
  },
  { kind: "file", matches: () => true, exists: (name) => existsSync(join(ROOT, name)) },
];

function offenseOf(name) {
  const { kind, exists } = KINDS.find(({ matches }) => matches(name));
  return exists(name)
    ? null
    : `${name}: no such ${kind}. Fix: name a check that exists, or remove the row with its rule.`;
}

function namesOf(check) {
  return [...check.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
}

export function check(text) {
  const table = rows(text);
  const offenses = table.flatMap(({ line, check }) => {
    const names = namesOf(check);
    const found = names.length ? names.map(offenseOf).filter(Boolean) : [NO_NAME];
    return found.map((offense) => `AGENTS.md:${line}: ${offense}`);
  });
  return { rows: table.length, offenses };
}

if (import.meta.main) {
  const { rows: count, offenses } = check(readFileSync(join(ROOT, "AGENTS.md"), "utf8"));
  for (const offense of offenses) console.log(offense);
  const word = offenses.length === 1 ? "offense" : "offenses";
  console.log(`${offenses.length ? "fail" : "ok"}: ${count} rows, ${offenses.length} ${word}`);
  process.exitCode = offenses.length ? 1 : 0;
}
