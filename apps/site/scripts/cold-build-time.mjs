import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

const LIMIT_SECONDS = 22;
const env = { ...process.env, CLIENT: "cpc", BUILD_NOW: "2026-11-21T09:55:00-05:00" };

rmSync(".next", { recursive: true, force: true });
rmSync("out", { recursive: true, force: true });
const start = performance.now();
const run = spawnSync("pnpm", ["build"], { stdio: "inherit", env });
const seconds = (performance.now() - start) / 1000;
if (run.status !== 0) {
  console.error(`fail: the cold build of cpc exited ${run.status}`);
  process.exit(run.status ?? 1);
}
const line = `the cold build of cpc took ${seconds.toFixed(1)} s, with a limit of ${LIMIT_SECONDS} s`;
if (seconds > LIMIT_SECONDS) {
  console.error(`fail: ${line}`);
  process.exit(1);
}
console.log(`ok: ${line}`);
