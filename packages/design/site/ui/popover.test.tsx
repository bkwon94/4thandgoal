/**
 * Tests for the popover wrapper: the trigger opens one named dialog in the top layer, and each prop for an agent reaches its element.
 * Each test reads the screen through the roles of the ui-sdk part.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover";
// The jsdom stand-ins of the browser popover API, which the ui-sdk popover uses for the top layer.
import "./sheet-jsdom";

function Hint() {
  return (
    <Popover>
      <PopoverTrigger aria-label="Open the hint" data-agent-test="trigger">
        ?
      </PopoverTrigger>
      <PopoverContent aria-label="The hint" data-agent-test="content">
        <PopoverTitle>The hint</PopoverTitle>
      </PopoverContent>
    </Popover>
  );
}

describe("Popover", () => {
  it("passes aria-label and data-agent-* through to the trigger", () => {
    render(<Hint />);
    const trigger = screen.getByRole("button", { name: "Open the hint" });
    expect(trigger.getAttribute("data-agent-test")).toBe("trigger");
  });

  it("passes aria-label and data-agent-* through to the open dialog", async () => {
    render(<Hint />);
    fireEvent.click(screen.getByRole("button", { name: "Open the hint" }));
    const dialog = await screen.findByRole("dialog", { name: "The hint" });
    expect(dialog.getAttribute("data-agent-test")).toBe("content");
  });

  it("opens the dialog in the top layer as a browser popover, so no portal and no z-index place it", async () => {
    render(<Hint />);
    fireEvent.click(screen.getByRole("button", { name: "Open the hint" }));
    const dialog = await screen.findByRole("dialog", { name: "The hint" });
    expect(dialog.hasAttribute("popover")).toBe(true);
  });
});
