/**
 * Tests for the collapsible wrapper: the pass-through of the trigger, and the grow panel that opens on a press.
 * Each test reads the screen through the roles and the open state of the ui-sdk part.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible";

function Fold({ grow = false }: { grow?: boolean }) {
  return (
    <Collapsible>
      <CollapsibleTrigger aria-label="Show the fold" data-agent-test="fold">
        Fold
      </CollapsibleTrigger>
      <CollapsiblePanel grow={grow}>
        <p>The fold text</p>
      </CollapsiblePanel>
    </Collapsible>
  );
}

describe("Collapsible", () => {
  it("passes aria-label and data-agent-test through to the trigger", () => {
    render(<Fold />);
    const trigger = screen.getByRole("button", { name: "Show the fold" });
    expect(trigger.getAttribute("data-agent-test")).toBe("fold");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps the grow panel in the page, hidden, until the trigger opens it", async () => {
    render(<Fold grow />);
    const trigger = screen.getByRole("button", { name: "Show the fold" });
    const text = screen.getByText("The fold text");
    const panel = document.getElementById(trigger.getAttribute("aria-controls")!)!;
    expect(panel.contains(text)).toBe(true);
    expect(panel.hasAttribute("hidden")).toBe(true);
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await waitFor(() => expect(panel.hasAttribute("hidden")).toBe(false));
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await waitFor(() => expect(panel.hasAttribute("hidden")).toBe(true));
  });

  it("grows the panel on the grid rows, and turns each move off for reduced motion", () => {
    render(<Fold grow />);
    const trigger = screen.getByRole("button", { name: "Show the fold" });
    fireEvent.click(trigger);
    const panel = document.getElementById(trigger.getAttribute("aria-controls")!)!;
    // happy-dom loads no Tailwind CSS, so no computed style holds the motion here, and the test reads the classes. The
    // menu-sheet e2e spec measures the grow and the reduced-motion open in a browser.
    const moving = [panel, ...panel.querySelectorAll<HTMLElement>("*")].filter((part) =>
      /(^|\s)transition-/.test(part.className),
    );
    expect(panel.className).toContain("grid-rows-");
    expect(moving.length).toBeGreaterThan(0);
    for (const part of moving) expect(part.className).toContain("motion-reduce:transition-none");
  });
});
