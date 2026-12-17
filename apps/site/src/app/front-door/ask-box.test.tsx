import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, mock } from "bun:test";
import { AskBox } from "./ask-box";

afterEach(() => cleanup());

const field = () => screen.getByRole("textbox", { name: "Ask a question" });
const keyboardOpen = () => document.documentElement.hasAttribute("data-keyboard");

describe("AskBox as a Field", () => {
  it("ties the one field to the Ask form, so the field gets the id of the Field", () => {
    render(<AskBox />);
    const form = screen.getByRole("form", { name: "Ask" });
    expect(form.contains(field())).toBe(true);
    expect(field().id).not.toBe("");
  });
});

describe("AskBox and the keyboard", () => {
  it("marks no keyboard while the ask box has no focus", () => {
    render(<AskBox />);
    expect(keyboardOpen()).toBe(false);
  });

  it("marks the keyboard open while the ask box has the focus", () => {
    render(<AskBox />);
    act(() => field().focus());
    expect(keyboardOpen()).toBe(true);
  });

  it("clears the keyboard mark when the ask box loses the focus", () => {
    render(<AskBox />);
    act(() => field().focus());
    act(() => field().blur());
    expect(keyboardOpen()).toBe(false);
  });

  it("clears the keyboard mark when the ask box leaves the page with the focus", () => {
    render(<AskBox />);
    act(() => field().focus());
    cleanup();
    expect(keyboardOpen()).toBe(false);
  });

  it("keeps the focus in the ask box when a question goes", () => {
    render(<AskBox />);
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: "Who should I start?" } });
    fireEvent.submit(screen.getByRole("form", { name: "Ask" }));
    expect(keyboardOpen()).toBe(true);
  });

  it("keeps the focus in the ask box when the thumb presses Send", () => {
    render(<AskBox />);
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: "Who should I start?" } });
    expect(fireEvent.mouseDown(screen.getByRole("button", { name: "Send" }))).toBe(false);
  });

  it("closes the keyboard once a question goes", () => {
    const onAsk = mock();
    render(<AskBox onAsk={onAsk} />);
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: "Who should I start?" } });
    fireEvent.submit(screen.getByRole("form", { name: "Ask" }));
    expect(onAsk).toHaveBeenCalledWith("Who should I start?");
    expect(document.activeElement).not.toBe(field());
    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(false);
  });
});
