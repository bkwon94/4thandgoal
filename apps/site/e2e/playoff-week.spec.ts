import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { OUT, playoffWeekTests, ROUTES } from "./playoff-week";

test.use({ browserName: "webkit" });

const PAGE_LIMIT_KB = 35;

playoffWeekTests([
  { width: 390, height: 660 },
  { width: 810, height: 980 },
  { width: 1080, height: 740 },
]);

test("each playoff week page is at most 35 KB of HTML after gzip -9", () => {
  test.skip(ROUTES.length === 0, "the export holds no playoff week");
  for (const route of ROUTES) {
    const html = readFileSync(join(OUT, route, "index.html"));
    const kb = gzipSync(html, { level: 9 }).length / 1024;
    console.log(`${route}: ${kb.toFixed(1)} KB after gzip -9`);
    expect(kb, route).toBeLessThanOrEqual(PAGE_LIMIT_KB);
  }
});
