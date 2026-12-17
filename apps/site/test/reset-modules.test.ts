import { afterAll, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resetModules } from "./reset-modules";
import { stubEnv } from "./stubs";

// WARNING: Bun scans each parent folder on a first import, and the macOS temp folder is huge, so a module there times out under load.
const results = join(import.meta.dir, "..", "test-results");
mkdirSync(results, { recursive: true });
const folder = mkdtempSync(join(results, "reset-modules-"));
const reader = join(folder, "reader.js");
writeFileSync(reader, 'export const seen = process.env.RESET_MODULES_VALUE ?? "unset";\n');

afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("resetModules", () => {
  it("loads a module again, so it reads the env as it is now", async () => {
    stubEnv("RESET_MODULES_VALUE", "first");
    const first = await import(reader);
    stubEnv("RESET_MODULES_VALUE", "second");
    expect((await import(reader)).seen).toBe("first");

    resetModules();
    const second = await import(reader);

    expect(first.seen).toBe("first");
    expect(second.seen).toBe("second");
  });
});
