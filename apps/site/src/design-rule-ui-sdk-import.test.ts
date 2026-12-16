import { describe, expect, it } from "bun:test";
import { lintFixture } from "./design-rule-lint";

const lint = lintFixture;

describe("the @ui-sdk import rule", () => {
  it("fails a file outside the ui folder that imports @ui-sdk/react, at the line of the import", () => {
    const { status, output } = lint("outside/top-band.tsx");
    expect(status).not.toBe(0);
    expect(output).toContain("top-band.tsx:5:");
    expect(output).toContain("no-restricted-imports");
    expect(output).toContain("Import the wrapper in the ui folder of the design package.");
  });

  it("passes a file in the fixture copy of the ui folder that imports @ui-sdk/react", () => {
    const { status, output } = lint("ui/sheet.tsx");
    expect(output).not.toContain("no-restricted-imports");
    expect(status).toBe(0);
  });
});
