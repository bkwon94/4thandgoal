import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { readPick } from "../flow-pick.mjs";
import { fillWord, parseCommand, PROOF, SEASON, SIZES, splitWords } from "./commands.mjs";

export { fillWord, PROOF, SEASON, splitWords };
import { ROOT } from "./instance.mjs";
import { gitEnv } from "./source.mjs";

export const MAP = join(ROOT, "verify-map", "features");
export const HARNESS = "verify";
export const README_H2S = [
  "Baseline preconditions",
  "Driving conventions",
  "Proof and skip reporting",
  "Feature entry contract",
  "Features",
];
export const FEATURE_H2S = [
  "Sub-features",
  "How to get to it (user POV)",
  `Driving it with ${HARNESS}`,
  "Gotchas",
];
export const CONDITIONS = ["Trades open", "Trades closed"];
export const PICK = "pick.json";
const DRIVEN = ["browser", "run", "doctor"];
const PROOF_FLAGS = ["path", "out"];

const LABELED = /^- \*\*(.+?)\.\*\*(.*)$/;
const COMMAND = /`(bin\/verify [^`]+)`/g;
const SUB_FEATURE = /^- `([a-z0-9-]+)` \S/;
const CONDITION = /^(.*) \(([^)]+)\)$/;
const LINK = /\]\(\.\/([^)]+\.md)\)/g;
const WEEK_NUMBER = /(?<!<)\b(?:week|wk)[ =-]?\d+\b/gi;

function weekOffenses(file, text) {
  return text
    .split("\n")
    .flatMap((line, index) =>
      [...line.matchAll(WEEK_NUMBER)].map(
        ([number]) =>
          `${file}:${index + 1} names the week "${number}". Write <week>, <week-1>, or <week-2> in its place.`,
      ),
    );
}

function sectionsOf(text) {
  const lines = text.split("\n");
  const sections = [];
  const head = [];
  lines.forEach((line, index) => {
    if (line.startsWith("## "))
      sections.push({ heading: line.slice(3).trim(), line: index + 1, lines: [] });
    else (sections.at(-1)?.lines ?? head).push({ text: line, line: index + 1 });
  });
  return { head, sections };
}

const paragraphsOf = (lines) =>
  lines
    .map((line) => line.text)
    .join("\n")
    .split(/\n\s*\n/)
    .filter((block) => block.trim() !== "");

function h2Offenses(file, headings, contract) {
  const offenses = [];
  for (const name of contract)
    if (!headings.includes(name)) offenses.push(`${file} has no H2 "${name}"`);
  for (const name of headings)
    if (!contract.includes(name)) offenses.push(`${file} has the extra H2 "${name}"`);
  const known = headings.filter((name) => contract.includes(name));
  const order = contract.filter((name) => known.includes(name));
  if (offenses.length === 0 && known.join("\n") !== order.join("\n"))
    offenses.push(
      `${file} has the H2s in the wrong order: ${contract.map((name) => `"${name}"`).join(", ")} is the order`,
    );
  return offenses;
}

function commandOffenses(file, label, command) {
  const at = `${file}: the bullet "${label}" runs "${command}"`;
  let parsed;
  try {
    parsed = parseCommand(splitWords(command).slice(1));
  } catch (error) {
    return [`${at}, and the CLI says: ${error.message}`];
  }
  if (parsed.help || !DRIVEN.includes(parsed.command))
    return [
      `${at}, and map drive runs only the commands ${DRIVEN.slice(0, -1).join(", ")}, and ${DRIVEN.at(-1)}`,
    ];
  return PROOF_FLAGS.filter(
    (flag) => flag in parsed.flags && !parsed.flags[flag].startsWith(`${PROOF}/`),
  ).map(
    (flag) =>
      `${file}: the bullet "${label}" writes "${parsed.flags[flag]}", and a proof file goes under ${PROOF}/`,
  );
}

export function conditionOf(label) {
  const conditional = CONDITION.exec(label);
  if (!conditional) return { condition: null, sizes: null, known: true };
  const text = conditional[2];
  if (CONDITIONS.includes(text)) return { condition: text, sizes: null, known: true };
  const sizes = text.split(", ");
  if (sizes.every((size) => SIZES.includes(size))) return { condition: null, sizes, known: true };
  return { condition: null, sizes: null, known: false };
}

function recipeOf(file, lines) {
  const offenses = [];
  const body = lines.filter((line) => line.text.trim() !== "");
  if (body[0]?.text.trim() !== "Preconditions:")
    offenses.push(`${file}: "${FEATURE_H2S[2]}" does not start with "Preconditions:"`);
  const bullets = [];
  for (const line of body) {
    const labeled = LABELED.exec(line.text);
    if (!labeled) {
      if (bullets.length > 0)
        offenses.push(
          `${file}:${line.line} holds a line after the first labeled bullet that is no labeled bullet`,
        );
      continue;
    }
    const label = labeled[1];
    const { condition, sizes, known } = conditionOf(label);
    if (!known)
      offenses.push(
        `${file}: the bullet "${label}" ends with the condition "${CONDITION.exec(label)[2]}", and a condition is "${CONDITIONS[0]}", "${CONDITIONS[1]}", or a list of the sizes ${SIZES.join(", ")}`,
      );
    const commands = [...labeled[2].matchAll(COMMAND)].map((match) => match[1]);
    if (commands.length === 0)
      offenses.push(`${file}: the bullet "${label}" has no bin/verify command`);
    for (const command of commands) offenses.push(...commandOffenses(file, label, command));
    bullets.push({ label, condition, sizes, commands, line: line.line });
  }
  return { bullets, offenses };
}

export function readFeature(path) {
  const file = basename(path);
  const text = readFileSync(path, "utf8");
  const { head, sections } = sectionsOf(text);
  const offenses = [];
  const title = head.find((line) => line.text.trim() !== "");
  if (!title?.text.startsWith("# ")) offenses.push(`${file} does not start with an H1`);
  const paragraphs = paragraphsOf(head.filter((line) => line !== title));
  if (paragraphs.length !== 1)
    offenses.push(
      `${file} has ${paragraphs.length} paragraphs between the H1 and the first H2, and the contract is one`,
    );
  offenses.push(
    ...h2Offenses(
      file,
      sections.map((section) => section.heading),
      FEATURE_H2S,
    ),
  );
  const section = (name) => sections.find((each) => each.heading === name)?.lines ?? [];
  const items = section(FEATURE_H2S[0]).filter((line) => line.text.startsWith("- "));
  const ids = items.map((line) => SUB_FEATURE.exec(line.text)?.[1]).filter(Boolean);
  if (items.length === 0 || ids.length !== items.length)
    offenses.push(
      `${file}: each bullet of "${FEATURE_H2S[0]}" starts with a sub-feature id in backticks`,
    );
  const recipe = recipeOf(file, section(FEATURE_H2S[2]));
  return {
    name: file.replace(/\.md$/, ""),
    file,
    title: title?.text.replace(/^# /, "").trim() ?? "",
    ids,
    bullets: recipe.bullets,
    offenses: [...offenses, ...recipe.offenses, ...weekOffenses(file, text)],
  };
}

function readmeOffenses(dir, files) {
  const path = join(dir, "README.md");
  if (!existsSync(path)) return [`${dir} has no README.md`];
  const text = readFileSync(path, "utf8");
  const { head, sections } = sectionsOf(text);
  const offenses = weekOffenses("README.md", text);
  if (!head.find((line) => line.text.trim() !== "")?.text.startsWith("# "))
    offenses.push("README.md does not start with an H1");
  const headings = sections.map((section) => section.heading);
  if (headings.join("\n") !== README_H2S.join("\n"))
    offenses.push(
      `README.md has the H2s ${headings.map((name) => `"${name}"`).join(", ")}, and the contract is ${README_H2S.map((name) => `"${name}"`).join(", ")}`,
    );
  const index = sections.find((section) => section.heading === "Features")?.lines ?? [];
  const linked = index.flatMap((line) => [...line.text.matchAll(LINK)].map((match) => match[1]));
  for (const link of linked)
    if (!files.includes(link))
      offenses.push(`README.md links to ${link}, and the map has no such file`);
  for (const file of files)
    if (!linked.includes(file))
      offenses.push(`${file} has no entry in the Features section of README.md`);
  return offenses;
}

export const pickOf = (dir) => join(dirname(dir), PICK);

function pickOffenses(dir, features) {
  const path = pickOf(dir);
  if (!existsSync(path)) return [];
  let pick;
  try {
    pick = readPick(path);
  } catch (error) {
    return [error.message.replace(path, PICK)];
  }
  const titles = new Set(features.map((feature) => feature.title));
  return pick
    .filter((entry) => !titles.has(entry.name))
    .map(
      (entry) =>
        `${PICK} has the feature "${entry.name}", and no feature file has the title "${entry.name}"`,
    );
}

export function featureOfTitle(dir, name) {
  return featureFiles(dir)
    .map((file) => readFeature(join(dir, file)))
    .find((feature) => feature.title === name);
}

export const featureFiles = (dir) =>
  readdirSync(dir)
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .sort();

export function checkMap(dir = MAP) {
  const files = featureFiles(dir);
  const features = files.map((file) => readFeature(join(dir, file)));
  const offenses = [
    ...readmeOffenses(dir, files),
    ...features.flatMap((feature) => feature.offenses),
    ...pickOffenses(dir, features),
  ].map((message) => ({ message }));
  return { features, offenses };
}

const gitOut = (cwd, ...args) =>
  execFileSync("git", args, { cwd, env: gitEnv(), encoding: "utf8" }).trim();

export function staleMap(dir = MAP, ref = "HEAD") {
  const features = featureFiles(dir).map((file) => readFeature(join(dir, file)));
  const pick = readPick(pickOf(dir));
  const rows = pick.map((entry) => {
    const feature = features.find((each) => each.title === entry.name);
    const last = gitOut(dir, "log", "-1", "--format=%H", ref, "--", feature.file);
    const range = last ? `${last}..${ref}` : ref;
    const globs = entry.globs.map((glob) => `:(top,glob)${glob}`);
    const commits = Number(gitOut(dir, "rev-list", "--count", range, "--", ...globs));
    return { name: entry.name, state: commits > 0 ? "stale" : "fresh", commits };
  });
  const picked = new Set(pick.map((entry) => entry.name));
  const unpicked = features
    .filter((feature) => !picked.has(feature.title))
    .map((feature) => ({ name: feature.title, state: "no globs", commits: 0 }));
  return { rows: [...rows, ...unpicked] };
}
