/**
 * The commands pick and smoke of the CLI verify. pick prints the features that a diff picks. smoke drives the recipe of
 * each named feature on the live instance when Doctor is green for its client, and otherwise on its own instance, which
 * it launches in a temp folder and stops at the end. It never stops or changes the live instance.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describePick, diffFiles, pickFeatures, readPick } from "../flow-pick.mjs";
import { cleanupCommand } from "./cleanup.mjs";
import { runChecks } from "./doctor.mjs";
import { readInstance, ROOT } from "./instance.mjs";
import { launchCommand } from "./launch.mjs";
import { featureOfTitle, MAP, pickOf } from "./map.mjs";
import { CliError, nearest, shownPath } from "./output.mjs";
import { recipeSeason, recipeWeek } from "./season-state.mjs";
import { runSmoke } from "./smoke.mjs";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function pickCommand({ flags, positionals }, { write }) {
  const features = readPick(pickOf(MAP));
  const files = positionals.length > 0 ? positionals : diffFiles(flags.base ?? "main");
  const pick = pickFeatures(features, files);
  for (const line of describePick(pick).split("\n")) write(line);
  write(`ok: ${plural(pick.features.length, "feature")} picked`);
  return 0;
}

/* The picked features of the pick list beside the map, each with the bullets of the recipe of its feature file. */
function smokeFeatures(map, names) {
  const pick = readPick(pickOf(map));
  const known = pick.map((entry) => entry.name);
  for (const name of names)
    if (!known.includes(name)) {
      const near = nearest(name, known);
      throw new CliError(2, `unknown feature "${name}". The nearest feature is "${near}".`, {
        next: "bin/verify pick",
      });
    }
  return pick
    .filter((entry) => names.length === 0 || names.includes(entry.name))
    .map((entry) => {
      const feature = featureOfTitle(map, entry.name);
      if (!feature || feature.offenses.length > 0)
        throw new CliError(
          2,
          feature
            ? `the recipe of "${entry.name}" breaks the feature entry contract`
            : `pick.json has the feature "${entry.name}", and no feature file has that title`,
          { next: "bin/verify map check" },
        );
      return { ...entry, bullets: feature.bullets };
    });
}

/* The live instance of the client when Doctor is green for it, or null. Each line says why the run uses it or not. */
async function greenInstance(home, client, write) {
  let instance;
  try {
    instance = readInstance(home);
  } catch (error) {
    write(`smoke: ${error.message}, so the run launches its own instance of ${client}`);
    return null;
  }
  if (!instance) {
    write(`smoke: no instance is live, so the run launches its own instance of ${client}`);
    return null;
  }
  if (instance.client !== client) {
    write(
      `smoke: the live instance is of ${instance.client}, so the run launches its own instance of ${client}`,
    );
    return null;
  }
  const results = await runChecks(instance, { home, root: ROOT });
  const failed = results.filter((result) => !result.ok);
  if (failed.length > 0) {
    for (const result of failed) write(`smoke: Doctor: ${result.line}`);
    write(
      `smoke: Doctor is red for ${client}, so the run launches its own instance and leaves the live one alone`,
    );
    return null;
  }
  write(
    `smoke: uses the live instance of ${client} at ${instance.site.url}: Doctor passes ${results.length} of ${results.length} checks`,
  );
  return instance;
}

async function stopOwn(own, write) {
  try {
    await cleanupCommand({}, { home: own, write });
  } catch (error) {
    write(`fail: ${error.message}`);
  }
  rmSync(own, { recursive: true, force: true });
}

export async function smokeCommand({ flags, positionals }, { home, cwd, write }) {
  const client = flags.client ?? "cpc";
  const map = flags.map ? resolve(cwd, flags.map) : MAP;
  const out = resolve(cwd, flags.out);
  const features = smokeFeatures(map, positionals);
  let instance = await greenInstance(home, client, write);
  const own = instance ? null : mkdtempSync(join(tmpdir(), "verify-smoke-"));
  const stop = async () => {
    await stopOwn(own, write);
    process.exit(130);
  };
  if (own) for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, stop);
  let failures;
  try {
    if (own) {
      await launchCommand({ flags: { client } }, { home: own, write });
      instance = readInstance(own);
    }
    ({ failures } = await runSmoke({
      features,
      url: instance.site.url,
      api: instance.api.url,
      out,
      tradesClosed: instance.tradesClosed === true,
      season: recipeSeason(instance),
      week: recipeWeek(instance),
      log: write,
    }));
  } finally {
    if (own) {
      for (const signal of ["SIGINT", "SIGTERM"]) process.off(signal, stop);
      await stopOwn(own, write);
    }
  }
  const log = shownPath(flags.out, "smoke.log");
  if (failures.length > 0)
    throw new CliError(
      1,
      `the smoke run is red: ${plural(failures.length, "failure")}. See ${log}.`,
    );
  write(`ok: the smoke run of ${plural(features.length, "feature")} is green. See ${log}.`);
  return 0;
}
