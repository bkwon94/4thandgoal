/**
 * Tests for the button, the wrapper of the ui-sdk Button.
 * They read the role, the name, and the state attributes that a reader, a screen reader, and an agent get.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import { Button } from "./button";

/* A press that stays open until the test calls the returned function. */
function openPress() {
  let finish = () => {};
  const press = () => new Promise<void>((resolve) => (finish = resolve));
  return { press, finish: () => finish() };
}

describe("the button", () => {
  it("passes aria-label and a data-agent attribute through to the element with the role", () => {
    render(<Button variant="plain" aria-label="Close the sheet" data-agent-test="close" />);
    const button = screen.getByRole("button", { name: "Close the sheet" });
    expect(button.getAttribute("data-agent-test")).toBe("close");
    expect(button.getAttribute("data-slot")).toBe("button");
  });

  it("keeps only the given classes for the plain variant, and adds the site classes for the default variant", () => {
    render(
      <>
        <Button variant="plain" className="own">
          Plain
        </Button>
        <Button className="own">Default</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Plain" }).className).toBe("own");
    const fallback = screen.getByRole("button", { name: "Default" }).className.split(" ");
    expect(fallback).toContain("own");
    expect(fallback).toContain("bg-primary");
  });

  it("renders the element of the render prop as the button, with its own attributes", () => {
    let presses = 0;
    render(
      <Button
        variant="plain"
        render={<span data-agent-test="grade" />}
        onClick={() => {
          presses += 1;
        }}
      >
        Go to the grade
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Go to the grade" });
    expect(button.tagName).toBe("SPAN");
    expect(button.getAttribute("data-agent-test")).toBe("grade");
    fireEvent.click(button);
    expect(presses).toBe(1);
  });

  it("with pending, goes pending on a press whose handler returns a Promise, and keeps its label and its focus", async () => {
    const { press, finish } = openPress();
    render(
      <Button variant="plain" pending onClick={press}>
        Grade the Trade
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Grade the Trade" });
    button.focus();
    // A keyboard tap on a native button is a click.
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute("aria-busy")).toBe("true"));
    expect(button.hasAttribute("data-pending")).toBe(true);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.textContent).toBe("Grade the Trade");
    expect(document.activeElement).toBe(button);
    finish();
    await waitFor(() => expect(button.hasAttribute("data-pending")).toBe(false));
  });

  it("with pending, ignores a second press while it is pending", () => {
    let presses = 0;
    const { press, finish } = openPress();
    render(
      <Button
        variant="plain"
        pending
        onClick={() => {
          presses += 1;
          return press();
        }}
      >
        Grade the Trade
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Grade the Trade" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(presses).toBe(1);
    finish();
  });

  it("with pending, announces the pending message after a second", async () => {
    const { press } = openPress();
    render(
      <Button variant="plain" pending onClick={press} pendingAnnouncement="Grading the trade">
        Grade the Trade
      </Button>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Grade the Trade" }));
    expect(await screen.findByText("Grading the trade", {}, { timeout: 2500 })).toBeTruthy();
  });

  it("with no pending, stays pressable while the Promise of its handler runs", async () => {
    let presses = 0;
    const { press, finish } = openPress();
    render(
      <Button
        variant="plain"
        onClick={() => {
          presses += 1;
          return press();
        }}
      >
        Open the sheet
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Open the sheet" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(presses).toBe(2);
    expect(button.hasAttribute("data-pending")).toBe(false);
    expect(button.hasAttribute("aria-busy")).toBe(false);
    finish();
  });
});
