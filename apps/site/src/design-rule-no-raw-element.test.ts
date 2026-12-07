/**
 * Runs the real Oxlint config of the repo root on the fixtures of the element rule design(no-raw-element).
 * Each case checks the exit code of the lint and the rule name, the line, and the wrapper in its output (ADR 0035, ADR 0038).
 */
import { describe, expect, it } from "bun:test";
import { lintFixture } from "./design-rule-lint";

const lint = (fixture: string) => lintFixture(`no-raw-element/${fixture}`);

describe("the element rule", () => {
  it("fails a raw button outside the ui folder, at its line, and names the wrapper", () => {
    const { status, output } = lint("outside/raw-button.tsx");
    expect(status).not.toBe(0);
    expect(output).toContain("design(no-raw-element)");
    expect(output).toContain("raw-button.tsx:6:");
    // The rule cannot tell a sync action from an async one, so the message names the prop for an async action.
    expect(output).toContain(
      'Use `Button` from the ui folder. `variant="plain"` keeps your own classes, and `pending` marks an async action.',
    );
    expect(output).not.toContain("PendingButton");
  });

  it("fails a raw dialog outside the ui folder, at its line, and names the wrapper", () => {
    const { status, output } = lint("outside/raw-dialog.tsx");
    expect(status).not.toBe(0);
    expect(output).toContain("design(no-raw-element)");
    expect(output).toContain("raw-dialog.tsx:6:");
    expect(output).toContain("Use `Sheet` from the ui folder.");
  });

  it("fails a raw input outside the ui folder, at its line, and names the wrapper", () => {
    const { status, output } = lint("outside/raw-input.tsx");
    expect(status).not.toBe(0);
    expect(output).toContain("design(no-raw-element)");
    expect(output).toContain("raw-input.tsx:6:");
    expect(output).toContain(
      "Use `Input` from the ui folder. A choice uses `RadioGroup` or `CheckboxGroup`.",
    );
  });

  it("fails a raw select outside the ui folder, at its line, and names RadioGroup and Tabs", () => {
    const { status, output } = lint("outside/raw-select.tsx");
    expect(status).not.toBe(0);
    expect(output).toContain("design(no-raw-element)");
    expect(output).toContain("raw-select.tsx:6:");
    expect(output).toContain("Use `RadioGroup` for a short list, or `Tabs` to switch a view.");
  });

  it("fails a motion.button outside the ui folder with the text of a raw button", () => {
    const { status, output } = lint("outside/motion-button.tsx");
    expect(status).not.toBe(0);
    expect(output).toContain("design(no-raw-element)");
    expect(output).toContain("motion-button.tsx:8:");
    expect(output).toContain(
      'A raw <motion.button> skips the wrapper of the ui folder. Use `Button` from the ui folder. `variant="plain"` keeps your own classes, and `pending` marks an async action.',
    );
  });

  it("fails the motion form of an input, a select, and a dialog, each with the text of its raw element", () => {
    const { status, output } = lint("outside/motion-forms.tsx");
    expect(status).not.toBe(0);
    expect(output).toContain("motion-forms.tsx:9:");
    expect(output).toContain(
      "A raw <motion.dialog> skips the wrapper of the ui folder. Use `Sheet` from the ui folder.",
    );
    expect(output).toContain("motion-forms.tsx:10:");
    expect(output).toContain(
      "A raw <motion.input> skips the wrapper of the ui folder. Use `Input` from the ui folder.",
    );
    expect(output).toContain("motion-forms.tsx:11:");
    expect(output).toContain(
      "A raw <motion.select> skips the wrapper of the ui folder. Use `RadioGroup` for a short list, or `Tabs` to switch a view.",
    );
  });

  it("passes a motion.button in the render prop of the Button wrapper", () => {
    const { status, output } = lint("outside/motion-button-render.tsx");
    expect(output).not.toContain("no-raw-element");
    expect(status).toBe(0);
  });

  it("fails an import of Base UI outside the ui folder and in it", () => {
    for (const fixture of ["outside/base-ui-import.tsx", "site/ui/base-ui-import.tsx"]) {
      const { status, output } = lint(fixture);
      expect(status).not.toBe(0);
      expect(output).toContain("design(no-raw-element)");
      expect(output).toContain("base-ui-import.tsx:5:");
      expect(output).toContain("Base UI left the repo. Use the ui-sdk wrapper of the ui folder.");
    }
  });

  it("fails an import of framer-motion in the ui folder and passes one outside it", () => {
    const inside = lint("site/ui/framer-motion-import.tsx");
    expect(inside.status).not.toBe(0);
    expect(inside.output).toContain("design(no-raw-element)");
    expect(inside.output).toContain("framer-motion-import.tsx:5:");
    expect(inside.output).toContain(
      "Motion inside a part comes from ui-sdk state attributes. Page motion stays outside the ui folder.",
    );
    const outside = lint("outside/framer-motion-import.tsx");
    expect(outside.output).not.toContain("no-raw-element");
    expect(outside.status).toBe(0);
  });

  it("passes a raw button in a test file", () => {
    const { status, output } = lint("outside/raw-button.test.tsx");
    expect(output).not.toContain("no-raw-element");
    expect(status).toBe(0);
  });

  it("passes a raw button and a raw dialog in the ui folder", () => {
    const { status, output } = lint("site/ui/plain-button.tsx");
    expect(output).not.toContain("no-raw-element");
    expect(status).toBe(0);
  });
});
