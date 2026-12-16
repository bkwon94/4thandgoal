import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { GradeBar } from "./grade-bar";

afterEach(cleanup);

const grade = () => Promise.resolve();
const classes = (button: HTMLElement) => button.className.split(/\s+/);

const MUTED = ["border-rule", "bg-raised", "text-mute"];
const ACCENT = ["bg-accent", "text-on-dark"];

describe("the grade bar", () => {
  it("shows Grading… in the muted style while grading is true, and Grade the Trade in the accent style after", () => {
    const { rerender } = render(<GradeBar ready grading level={1} onGrade={grade} />);
    const busy = screen.getByRole("button");
    expect(busy.textContent).toBe("Grading…");
    expect(classes(busy)).toEqual(expect.arrayContaining(MUTED));
    expect(classes(busy)).not.toEqual(expect.arrayContaining(ACCENT));
    expect((busy as HTMLButtonElement).disabled).toBe(false);

    rerender(<GradeBar ready grading={false} level={1} onGrade={grade} />);
    const idle = screen.getByRole("button");
    expect(idle.textContent).toBe("Grade the Trade");
    expect(classes(idle)).toEqual(expect.arrayContaining(ACCENT));
    for (const name of MUTED) expect(classes(idle)).not.toContain(name);
  });
});
