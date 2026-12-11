/**
 * Tests of the flow pick of the verify skill on the real flow list: the globs of a diff pick the flows.
 * A diff of one app folder picks its flow, a diff of the pipeline picks none, and a shared part picks each flow.
 */
import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "smol-toml";
import { describePick, FLOW_LIST, pickFlows, readFlowGlobs } from "./flow-pick.mjs";

const flows = readFlowGlobs(FLOW_LIST);
const ALL = [
  "Front door",
  "Passphrase",
  "Week report",
  "Managers index",
  "Manager page",
  "Analyzer",
  "Power rankings",
  "Midseason report",
  "The Race",
];
const CLIENTS = join(FLOW_LIST, "..", "..", "..", "..", "..", "clients");

/* Each package of a client builds the page of its folder of src/app/_routes/, and the flag front_door off builds the ask folder. */
function builtFolders() {
  const built = new Set();
  for (const slug of readdirSync(CLIENTS)) {
    const client = parse(readFileSync(join(CLIENTS, slug, "client.toml"), "utf8"));
    for (const name of client.packages) built.add(name);
    if (client.front_door !== true) built.add("ask");
  }
  return [...built];
}

describe("the flow pick", () => {
  it("picks only Analyzer for a diff of the analyzer site folder", () => {
    expect(pickFlows(flows, ["apps/site/src/app/_routes/analyzer/home.tsx"]).flows).toEqual([
      "Analyzer",
    ]);
  });

  it("picks only Analyzer for a diff of the site side of the analyzer package", () => {
    expect(pickFlows(flows, ["packages/analyzer/site/form/trade-form.tsx"]).flows).toEqual([
      "Analyzer",
    ]);
  });

  it("picks no flow for a diff of the pipeline only, and says that the rebuild covers it", () => {
    const pick = pickFlows(flows, ["apps/pipeline/src/cornerstone/build.py"]);
    expect(pick.flows).toEqual([]);
    expect(describePick(pick)).toBe(
      "No flow: the diff touches the pipeline only, and the base and head rebuild covers it.",
    );
  });

  it("picks each flow for a diff of the design package", () => {
    const pick = pickFlows(flows, ["packages/design/site/ui/button.tsx"]);
    expect(pick.flows).toEqual(ALL);
    expect(describePick(pick)).toBe(ALL.join("\n"));
  });

  it("picks each flow for a diff of the shell of the site", () => {
    expect(pickFlows(flows, ["apps/site/src/app/layout.tsx"]).flows).toEqual(ALL);
  });

  it("picks no flow for a diff of records only, and says that no glob matches", () => {
    const pick = pickFlows(flows, [".scratch/trusted-green/PRD.md", "docs/adr/0001.md"]);
    expect(pick.flows).toEqual([]);
    expect(describePick(pick)).toBe(
      "No flow: no file of the diff matches a glob of the flow list.",
    );
  });

  it("picks the flows of each file of a mixed diff, in the order of the flow list", () => {
    const files = [
      "apps/site/src/app/_routes/rankings/page.tsx",
      "apps/pipeline/x.py",
      "packages/week/site/hero.tsx",
    ];
    expect(pickFlows(flows, files).flows).toEqual(["Week report", "Power rankings"]);
  });

  it("picks a flow for the page of each folder of src/app/_routes/ that a client builds", () => {
    const unpicked = builtFolders().filter(
      (folder) =>
        pickFlows(flows, [`apps/site/src/app/_routes/${folder}/page.tsx`]).flows.length === 0,
    );
    expect(unpicked).toEqual([]);
  });
});
