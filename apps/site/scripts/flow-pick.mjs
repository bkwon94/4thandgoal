/**
 * The pick of the verify skill: the globs of the diff since the merge base pick the features of the pick list pick.json.
 * bin/verify pick prints one picked feature per line, or why it picks none. The smoke run drives the recipe of each one.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gitEnv } from "./verify/source.mjs";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..", "..");
export const PICK_LIST = join(ROOT, "verify-map", "pick.json");

/* The keys of one feature of the pick list. Any other key, such as steps, is an error: the recipe holds the steps. */
export const PICK_KEYS = ["name", "globs", "claude", "layout"];

/*
 * The shared parts of the site. A change to one of them can break each page, so it picks each feature.
 * The smoke run, the skill verify, and its map are shared too, because a change to them changes each recipe.
 */
export const SHARED_GLOBS = [
  "packages/design/site/**",
  "packages/league/site/**",
  "apps/site/src/app/layout.tsx",
  "apps/site/src/app/globals.css",
  "apps/site/src/app/fonts/**",
  "apps/site/src/app/shell-props.ts",
  "apps/site/src/app/viewport.ts",
  "apps/site/src/lib/**",
  "apps/site/scripts/client-build.mjs",
  "apps/site/next.config.*",
  "apps/site/package.json",
  "pnpm-lock.yaml",
  "apps/site/e2e/evidence.ts",
  "apps/site/e2e/floor.ts",
  "apps/site/e2e/smoke.ts",
  "apps/site/e2e/local-api.ts",
  "apps/site/scripts/verify/**",
  ".claude/plugin/skills/verify/**",
  "verify-map/**",
];

/* The folders of the pipeline. A diff of these only picks no feature, because the base and head rebuild covers it. */
const PIPELINE_GLOBS = ["apps/pipeline/**", "packages/*/python/**"];

/* A glob as a RegExp: "**" matches any run of folders, "*" matches within one name, and each other character matches itself. */
function globRegExp(glob) {
  let source = "";
  for (let index = 0; index < glob.length; index += 1) {
    if (glob.startsWith("**/", index)) {
      source += "(?:.*/)?";
      index += 2;
    } else if (glob.startsWith("**", index)) {
      source += ".*";
      index += 1;
    } else if (glob[index] === "*") {
      source += "[^/]*";
    } else {
      source += glob[index].replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${source}$`);
}

const matchesAny = (file, globs) => globs.some((glob) => globRegExp(glob).test(file));

/* Reads the pick list and checks each feature. The error names the file, the feature, and the key. */
export function readPick(file) {
  const list = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(list)) throw new Error(`${file}: the file must hold a list of features`);
  const names = new Set();
  return list.map((feature, index) => {
    const at = `${file}: feature ${index + 1}`;
    if (typeof feature !== "object" || feature === null || Array.isArray(feature))
      throw new Error(`${at} must be an object`);
    for (const key of Object.keys(feature))
      if (!PICK_KEYS.includes(key))
        throw new Error(
          `${at}: unknown key "${key}". The known keys are ${PICK_KEYS.join(", ")}. The recipe of the feature file holds the steps.`,
        );
    const { name, globs, claude, layout } = feature;
    if (typeof name !== "string" || name === "" || names.has(name))
      throw new Error(`${at}: "name" must be a distinct name`);
    names.add(name);
    if (!Array.isArray(globs) || !globs.every((glob) => typeof glob === "string" && glob !== ""))
      throw new Error(`${at} "${name}": "globs" must be a list of globs`);
    if (typeof claude !== "boolean")
      throw new Error(`${at} "${name}": "claude" must be true or false`);
    if (typeof layout !== "boolean")
      throw new Error(`${at} "${name}": "layout" must be true or false`);
    return { name, globs, claude, layout };
  });
}

/*
 * Picks the features of a diff, in the order of the pick list. A file of a shared part picks each feature.
 * The result keeps whether the diff touches the pipeline only, so the output can say why it picks no feature.
 */
export function pickFeatures(features, files) {
  const shared = files.some((file) => matchesAny(file, SHARED_GLOBS));
  const picked = features.filter(
    (feature) => shared || files.some((file) => matchesAny(file, feature.globs)),
  );
  const pipelineOnly = files.length > 0 && files.every((file) => matchesAny(file, PIPELINE_GLOBS));
  return { features: picked.map((feature) => feature.name), pipelineOnly };
}

/* The output of the pick: one feature name per line, or one line that says why the pick is empty. */
export function describePick(pick) {
  if (pick.features.length > 0) return pick.features.join("\n");
  if (pick.pipelineOnly)
    return "No feature: the diff touches the pipeline only, and the base and head rebuild covers it.";
  return "No feature: no file of the diff matches a glob of the pick list.";
}

/* The files of the diff since the merge base of the ref and HEAD: the commits, the changes of the worktree, and the new files. */
export function diffFiles(base) {
  const git = (...args) =>
    execFileSync("git", args, { cwd: ROOT, env: gitEnv(), encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
  const [mergeBase] = git("merge-base", base, "HEAD");
  return [
    ...new Set([
      ...git("diff", "--name-only", mergeBase),
      ...git("ls-files", "--others", "--exclude-standard"),
    ]),
  ];
}
