import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { freePort } from "../e2e/local-api.ts";
import { serveDir } from "../e2e/serve.ts";

const SITE = process.cwd();
const ROOT = resolve(SITE, "..", "..");
const BASE = process.env.PIXEL_BASE || "main";
const BUILD_NOW = process.env.BUILD_NOW || "2026-11-21T09:55:00-05:00";
const DIR = process.env.PIXEL_DIR || join(tmpdir(), "4thandgoal-pixel-diff", basename(ROOT));

function run(command, args, options = {}) {
  return new Promise((done) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.on("exit", (code) => done(code ?? 1));
    child.on("error", () => done(1));
  });
}

async function must(label, command, args, options) {
  const code = await run(command, args, options);
  if (code !== 0) throw new Error(`${label} failed with exit code ${code}`);
}

function buildEnv() {
  const env = { ...process.env, CLIENT: "cpc", BUILD_NOW };
  delete env.NEXT_PUBLIC_API_URL;
  return env;
}

async function baseCheckout(sha) {
  const dir = join(DIR, "base");
  const marker = join(dir, ".pixel-base");
  if (existsSync(marker) && readFileSync(marker, "utf8") === sha) return dir;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await must("git archive", "sh", [
    "-c",
    `git -C "$1" archive "$2" | tar -x -C "$3"`,
    "sh",
    ROOT,
    sha,
    dir,
  ]);
  await must(
    "pnpm install of the base",
    "pnpm",
    ["install", "--frozen-lockfile", "--prefer-offline"],
    {
      cwd: dir,
    },
  );
  writeFileSync(marker, sha);
  return dir;
}

async function shots(out, port, args) {
  const server = await serveDir(out, port);
  try {
    return await run(
      "pnpm",
      ["exec", "playwright", "test", "-c", "pixel-diff.config.ts", ...args],
      {
        env: { ...process.env, PIXEL_URL: server.url, PIXEL_DIR: DIR, BUILD_NOW },
      },
    );
  } finally {
    await server.close();
  }
}

async function main() {
  const sha = await new Promise((done, fail) => {
    const child = spawn("git", ["-C", ROOT, "rev-parse", `${BASE}^{commit}`]);
    let text = "";
    child.stdout.on("data", (chunk) => (text += chunk));
    child.on("exit", (code) =>
      code === 0 ? done(text.trim()) : fail(new Error(`no commit for ${BASE}`)),
    );
  });
  console.log(
    `pixel diff: base ${BASE} (${sha.slice(0, 8)}), BUILD_NOW ${BUILD_NOW}, folder ${DIR}`,
  );
  const base = await baseCheckout(sha);
  await must("the build of the base", "pnpm", ["build"], {
    cwd: join(base, "apps", "site"),
    env: buildEnv(),
  });
  await must("the build of the work tree", "pnpm", ["build"], { env: buildEnv() });

  const port = await freePort();
  rmSync(join(DIR, "shots"), { recursive: true, force: true });
  const written = await shots(join(base, "apps", "site", "out"), port, [
    "--update-snapshots=all",
    "--reporter=list",
  ]);
  if (written !== 0) throw new Error("the base pass failed, so the base shots are not whole");
  const code = await shots(join(SITE, "out"), port, []);
  console.log(
    `pixel diff: ${code === 0 ? "no shot differs" : "a shot differs"}. Report: ${join(DIR, "report", "index.html")}`,
  );
  return code;
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(`pixel diff: ${error.message}`);
    process.exit(1);
  },
);
