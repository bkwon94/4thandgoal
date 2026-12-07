/**
 * Tests for the input wrapper of the ui-sdk Input: a typed value reaches the caller with the reason of the change.
 * Each test finds the field by its role and its name.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { Input } from "./input";

afterEach(cleanup);

describe("Input", () => {
  it("reports a typed value with the reason input-change", () => {
    const changes: string[] = [];
    render(
      <Input
        aria-label="Passphrase"
        onValueChange={(value, details) => changes.push(`${value} ${details.reason}`)}
      />,
    );
    fireEvent.input(screen.getByRole("textbox", { name: "Passphrase" }), {
      target: { value: "abc" },
    });
    expect(changes).toEqual(["abc input-change"]);
  });

  it("keeps only the given classes with variant plain", () => {
    render(
      <Input variant="plain" aria-label="Ask a question" className="text-lead bg-transparent" />,
    );
    expect(screen.getByRole("textbox", { name: "Ask a question" }).className).toBe(
      "text-lead bg-transparent",
    );
  });
});
