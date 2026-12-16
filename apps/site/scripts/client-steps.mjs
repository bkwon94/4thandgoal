import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "smol-toml";
import { REPO_ROOT } from "./client-build.mjs";

const LOCAL_API_URL = "http://localhost:8080";

export const BUILD_NOW = "2026-11-21T09:55:00-05:00";

const TRADES_CLOSED_CLIENT = "cpc";

const SKIP_TYPES = { SKIP_BUILD_TYPES: "1" };

export function buildTypesEnv(env) {
  const shard = env.PLAYWRIGHT_SHARD;
  return shard && !shard.startsWith("1/") ? SKIP_TYPES : {};
}

export function stepsOfClient(slug) {
  const steps = stepsOfFinder(slug);
  if (slug === TRADES_CLOSED_CLIENT) steps.push({ script: "check:trades-closed" });
  return steps;
}

function stepsOfFinder(slug) {
  const toml = parse(readFileSync(join(REPO_ROOT, "clients", slug, "client.toml"), "utf8"));
  const steps = [
    { script: "build", env: { BUILD_NOW } },
    { script: "check:export" },
    { script: "check:floor" },
  ];
  if (toml.values?.analyzer?.finder !== true) return steps;
  steps.push({
    script: "build",
    env: { BUILD_NOW, NEXT_PUBLIC_API_URL: LOCAL_API_URL, ...SKIP_TYPES },
  });
  steps.push({ script: "check:grade-bar-export" });
  return steps;
}
