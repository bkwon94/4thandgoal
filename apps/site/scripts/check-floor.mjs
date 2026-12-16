import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);

const PASSES = [
  ["--project=floor"],
  ["--project=floor-timing", "--workers=1", "--pass-with-no-tests"],
];

for (const pass of PASSES) {
  const run = spawnSync("pnpm", ["exec", "playwright", "test", ...pass, ...args], {
    stdio: "inherit",
  });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
