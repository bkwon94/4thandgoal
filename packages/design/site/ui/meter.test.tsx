/**
 * Tests for the meter wrapper: the pass-through of aria-label and data-agent-test, and the value that a screen reader reads.
 * Each test reads the screen through the meter role.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { Meter, MeterIndicator, MeterTrack } from "./meter";

afterEach(cleanup);

describe("Meter", () => {
  it("passes aria-label and data-agent-test to the element with the role", () => {
    render(<Meter value={62.5} aria-label="Share of the points" data-agent-test="share" />);
    const meter = screen.getByRole("meter", { name: "Share of the points" });
    expect(meter.getAttribute("data-agent-test")).toBe("share");
  });

  it("reads its value and its range", () => {
    render(<Meter value={62.5} aria-label="Share of the points" />);
    const meter = screen.getByRole("meter");
    expect(meter.getAttribute("aria-valuenow")).toBe("62.5");
    expect(meter.getAttribute("aria-valuemin")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("100");
  });

  it("fills the track as wide as the value", () => {
    const { container } = render(
      <Meter value={40} aria-label="Storage">
        <MeterTrack>
          <MeterIndicator data-testid="fill" />
        </MeterTrack>
      </Meter>,
    );
    expect((screen.getByTestId("fill") as HTMLElement).style.width).toBe("40%");
    expect(container.querySelector("[role=meter]")).toBeTruthy();
  });
});
