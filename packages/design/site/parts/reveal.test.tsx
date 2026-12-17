import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { Reveal } from "./reveal";

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("data-hydrated");
});

describe("Reveal", () => {
  it("sets data-hydrated on the html element after render", () => {
    expect(document.documentElement.hasAttribute("data-hydrated")).toBe(false);
    render(<Reveal>Week 6</Reveal>);
    expect(document.documentElement.hasAttribute("data-hydrated")).toBe(true);
  });
});
