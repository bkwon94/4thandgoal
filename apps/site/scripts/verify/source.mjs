/**
 * The fingerprint of the source of a build: one hash per file that git tracks or sees as untracked, under the site, the
 * packages, and the client. Doctor compares it with the fingerprint of the launch.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/* The time limit of the git call of a fingerprint. A call past it throws. */
const GIT_MS = 30_000;

export const sourcePaths = (client) => ["apps/site", "packages", `clients/${client}`];

/* The env of a git call with no GIT_* value, so a git hook of the caller cannot point git at another repo. */
export const gitEnv = (env = process.env) =>
  Object.fromEntries(Object.entries(env).filter(([key]) => !key.startsWith("GIT_")));

export function fingerprint(root, paths) {
  const listed = execFileSync(
    "git",
    ["ls-files", "-z", "-co", "--exclude-standard", "--", ...paths],
    {
      cwd: root,
      env: gitEnv(),
      encoding: "utf8",
      timeout: GIT_MS,
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  const files = [...new Set(listed.split("\0").filter(Boolean))].sort();
  return Object.fromEntries(
    files.map((file) => {
      const path = join(root, file);
      const hash = existsSync(path)
        ? createHash("sha1").update(readFileSync(path)).digest("hex")
        : "missing";
      return [file, hash];
    }),
  );
}

/* The files whose hash differs, with each file that only one side has. */
export function changedFiles(before, after) {
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...names].filter((name) => before[name] !== after[name]).sort();
}
