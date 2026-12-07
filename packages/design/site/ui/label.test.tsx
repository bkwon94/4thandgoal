/**
 * Tests for the label wrapper of the ui-sdk Label: it names the control that its htmlFor points at.
 * Each test reads the name of the control through its role.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { Label } from "./label";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control";

afterEach(cleanup);

describe("Label", () => {
  it("names a group that a native label cannot reach, and a press focuses its checked item", async () => {
    render(
      <>
        <Label htmlFor="mode">Mode</Label>
        <SegmentedControl id="mode" defaultValue="find">
          <SegmentedControlItem value="grade">Grade a trade</SegmentedControlItem>
          <SegmentedControlItem value="find">Find a trade</SegmentedControlItem>
        </SegmentedControl>
      </>,
    );
    expect(await screen.findByRole("radiogroup", { name: "Mode" })).toBeTruthy();
    fireEvent.click(screen.getByText("Mode"));
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Find a trade" }));
  });
});
