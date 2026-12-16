import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { changedFilesSince, shardArg, testRuns, workerCount } from "./test-scope.mjs";

const SITE = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const PACKAGES = join(SITE, "..", "..", "packages");

// WARNING: Bun reads a bare argument as a name filter and runs every *.spec.ts, so each entry starts with ./ and names a narrow folder.
const TEST_FOLDERS = [
  "./src",
  "./scripts",
  "./test",
  "./properties",
  ...readdirSync(PACKAGES)
    .filter((name) => existsSync(join(PACKAGES, name, "site")))
    .map((name) => `../../packages/${name}/site`),
];

const workers = workerCount({ env: process.env, cores: availableParallelism() });

const base = process.env.BUN_TEST_BASE;
const runs = testRuns({
  base,
  changedFiles: base ? changedFilesSince(base) : [],
  files: (process.env.BUN_TEST_FILES ?? "").split(",").filter((file) => file !== ""),
  onlyFiles: process.env.BUN_TEST_ONLY_FILES === "1",
  folders: TEST_FOLDERS,
});
let status = 0;
for (const paths of runs) {
  const args = [
    "test",
    // WARNING: Framer Motion caches the first reduced-motion value per process, so bun test needs --isolate or later files read a wrong value.
    "--isolate",
    `--parallel=${workers}`,
    ...shardArg(process.env.BUN_TEST_SHARD),
    ...paths,
    ...process.argv.slice(2),
  ];
  console.log(`bun ${args.filter((arg) => !TEST_FOLDERS.includes(arg)).join(" ")}`);
  console.log(
    paths === TEST_FOLDERS
      ? "The run takes the full suite."
      : paths.includes(TEST_FOLDERS[0])
        ? `The run takes only the tests that the diff since ${base} can reach.`
        : "The run takes only the test files that read a changed path.",
  );
  const run = spawnSync("bun", args, { cwd: SITE, stdio: "inherit" });
  status ||= run.status ?? 1;
}
process.exit(status);
