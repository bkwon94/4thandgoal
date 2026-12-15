/** The commands map check, map drive, map stale, and features of the CLI verify: they read the feature map of the skill verify. */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { liveSession } from "./browser.mjs";
import { needInstance, ROOT } from "./instance.mjs";
import {
  checkMap,
  featureFiles,
  fillWord,
  MAP,
  readFeature,
  splitWords,
  staleMap,
} from "./map.mjs";
import { recipeSeason, recipeWeek } from "./season-state.mjs";
import { CliError, nearest, shownPath } from "./output.mjs";

const VERIFY = join(ROOT, "bin", "verify");
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const mapOf = ({ flags }, cwd) => (flags.map ? resolve(cwd, flags.map) : MAP);

function needMap(dir) {
  if (!existsSync(join(dir, "README.md")))
    throw new CliError(2, `${dir} holds no feature map: it has no README.md`, {
      next: "bin/verify map check --map <features folder>",
    });
}

export function featuresCommand(parsed, { cwd, write }) {
  const dir = mapOf(parsed, cwd);
  needMap(dir);
  const { features } = checkMap(dir);
  for (const feature of features)
    write(`${feature.name.padEnd(18)} ${feature.file.padEnd(22)} ${feature.ids.join(", ")}`);
  write(`ok: ${plural(features.length, "feature")}`);
  return 0;
}

function check(parsed, { cwd, write }) {
  const dir = mapOf(parsed, cwd);
  needMap(dir);
  const { features, offenses } = checkMap(dir);
  for (const offense of offenses) write(offense.message);
  const count = `${plural(features.length, "feature")}, ${plural(offenses.length, "offense")}`;
  if (offenses.length === 0) {
    write(`ok: ${count}`);
    return 0;
  }
  write(
    `fail: ${count}. The contract is in the section "Feature entry contract" of ${shownPath(parsed.flags.map ?? relative(ROOT, MAP), "README.md")}.`,
  );
  return 1;
}

/* Runs one command of a recipe as written, with <proof> as the proof folder, <season> as the current season, and <week>
   as its latest week, and gives its exit code and its lines. */
function runOne(words, { home, write }) {
  return new Promise((done) => {
    const child = spawn(VERIFY, words.slice(1), {
      cwd: ROOT,
      env: {
        ...process.env,
        VERIFY_HOME: home,
        PATH: `${dirname(process.execPath)}:${process.env.PATH ?? ""}`,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("close", (code) => {
      for (const line of output.trimEnd().split("\n")) if (line !== "") write(`  ${line}`);
      done(code ?? 1);
    });
  });
}

const quoted = (word) =>
  /^[\w@%+=:,./<>-]+$/.test(word) ? word : `"${word.replaceAll('"', '\\"')}"`;

async function drive(parsed, context) {
  const { cwd, home, write } = context;
  const dir = mapOf(parsed, cwd);
  needMap(dir);
  const name = parsed.positionals[0];
  const names = featureFiles(dir).map((file) => file.replace(/\.md$/, ""));
  if (!names.includes(name)) {
    const near = nearest(name, names);
    throw new CliError(2, `unknown feature "${name}". The nearest feature is "${near}".`, {
      next: `bin/verify map drive ${near} --out ${parsed.flags.out}`,
    });
  }
  const feature = readFeature(join(dir, `${name}.md`));
  if (feature.offenses.length > 0) {
    for (const offense of feature.offenses) write(offense);
    throw new CliError(2, `the recipe of ${name} breaks the feature entry contract`, {
      next: "bin/verify map check",
    });
  }
  const words = feature.bullets.flatMap((bullet) => bullet.commands.map(splitWords));
  const needsInstance =
    feature.bullets.some((bullet) => bullet.condition) ||
    words.some((each) => each[1] === "browser");
  const instance = needsInstance ? needInstance(home) : null;
  if (liveSession(home))
    throw new CliError(2, "a browser session is open, and a recipe starts with no session", {
      next: "bin/verify browser close",
    });
  const out = resolve(cwd, parsed.flags.out);
  mkdirSync(out, { recursive: true });
  const build = instance ? `Trades ${instance.tradesClosed ? "closed" : "open"}` : null;
  const values = { proof: out, season: recipeSeason(instance), week: recipeWeek(instance) };
  write(
    `drive ${name}: ${plural(feature.bullets.length, "bullet")}${instance ? `, on ${instance.client} with ${build}` : ""}, proof in ${shownPath(parsed.flags.out)}`,
  );
  let passed = 0;
  let skipped = 0;
  for (const bullet of feature.bullets) {
    if (bullet.condition && bullet.condition !== build) {
      write(`skipped: ${bullet.label}: the build of ${instance.client} has ${build}`);
      skipped += 1;
      continue;
    }
    if (bullet.sizes) {
      const size = liveSession(home)?.size;
      if (!size)
        throw new CliError(
          2,
          `the bullet "${bullet.label}" names sizes, and no browser session is open`,
          {
            next: "bin/verify map check",
          },
        );
      if (!bullet.sizes.includes(size)) {
        write(`skipped: ${bullet.label}: the browser session has the size ${size}`);
        skipped += 1;
        continue;
      }
    }
    for (const command of bullet.commands) {
      const argv = splitWords(command).map((word) => fillWord(word, values));
      write(`$ ${argv.map(quoted).join(" ")}`);
      const code = await runOne(argv, context);
      if (code === 0) continue;
      if (liveSession(home)) await runOne([VERIFY, "browser", "close"], context);
      write(`fail: ${bullet.label}: ${command} exited ${code}`);
      return 1;
    }
    write(`ok: ${bullet.label}`);
    passed += 1;
  }
  write(`ok: drove ${name}: ${passed} ok, ${skipped} skipped`);
  return 0;
}

const STALE_LINES = {
  stale: (row) => `stale: ${row.name}: ${row.commits} commits`,
  fresh: (row) => `fresh: ${row.name}`,
  "no globs": (row) => `no globs: ${row.name}`,
};

function stale(parsed, { cwd, write }) {
  const dir = mapOf(parsed, cwd);
  needMap(dir);
  const { rows } = staleMap(dir, parsed.flags.ref ?? "HEAD");
  for (const row of rows) write(STALE_LINES[row.state](row));
  const count = rows.filter((row) => row.state === "stale").length;
  write(`ok: ${plural(rows.length, "feature")}, ${count} stale`);
  return 0;
}

const MAP_HANDLERS = { check, drive, stale };

export async function mapCommand(parsed, context) {
  return MAP_HANDLERS[parsed.action](parsed, context);
}
