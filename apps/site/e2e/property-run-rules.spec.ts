/**
 * Proves the property run on a small real page: Bombadil drives the Chromium of Playwright with the spec of the site, and a
 * planted console error gives exit 1 and names its property. Each run stops at the first violation.
 */
import { expect, test } from "@playwright/test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exploreSite } from "../scripts/verify/explore.mjs";
import { serveDir } from "./serve";

// Bombadil bundles the spec and starts its own Chromium before the first state.
test.describe.configure({ timeout: 120_000 });

const roots: string[] = [];

test.afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

/* A temp site with one page at /, and a temp out folder for the run. */
function site(html: string): { dir: string; out: string } {
  const root = mkdtempSync(join(tmpdir(), "property-run-"));
  roots.push(root);
  const dir = join(root, "site");
  mkdirSync(dir);
  writeFileSync(join(dir, "index.html"), html);
  return { dir, out: join(root, "out") };
}

test("a planted console error gives exit 1 and the line violation: noConsoleErrors", async () => {
  const { dir, out } = site(`<html><head><title>Planted</title></head><body>
    <h1>Planted</h1>
    <script>console.error("planted")</script>
  </body></html>`);
  const server = await serveDir(dir);
  const lines: string[] = [];
  try {
    const result = await exploreSite({
      site: process.cwd(),
      url: `${server.url}/`,
      out,
      time: "60s",
      width: 1024,
      height: 768,
      exitOnViolation: true,
      log: (line) => lines.push(line),
    });
    expect(result.code).toBe(1);
    expect(lines).toContain(`violation: noConsoleErrors at ${server.url}/`);
    expect(lines.at(-1)).toMatch(/^Property run: \d+ states?, 1 violation$/);
  } finally {
    await server.close();
  }
});
