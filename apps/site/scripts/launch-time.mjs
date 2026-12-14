/**
 * The perf probe of a launch of cpc: it runs bin/verify launch, then bin/verify cleanup, and fails when the launch
 * is live after more than the limit. No check runs it, because the wall time of a shared runner varies.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const LIMIT_SECONDS = 10;
const VERIFY = join(process.cwd(), "..", "..", "bin", "verify");

const launch = spawnSync(VERIFY, ["launch", "--client", "cpc"], { encoding: "utf8" });
process.stdout.write(launch.stdout);
process.stderr.write(launch.stderr);
if (launch.status === 2) {
  process.exit(2);
}
spawnSync(VERIFY, ["cleanup"], { stdio: "inherit" });
const lastLine = `${launch.stdout}${launch.stderr}`.trim().split("\n").at(-1) ?? "";
const seconds = Number(lastLine.match(/^ok: cpc is live in ([\d.]+) s\./)?.[1]);
if (launch.status !== 0 || Number.isNaN(seconds)) {
  console.error(`fail: the launch of cpc exited ${launch.status}`);
  process.exit(1);
}
const line = `the launch of cpc took ${seconds} s, with a limit of ${LIMIT_SECONDS} s`;
if (seconds > LIMIT_SECONDS) {
  console.error(`fail: ${line}`);
  process.exit(1);
}
console.log(`ok: ${line}`);
