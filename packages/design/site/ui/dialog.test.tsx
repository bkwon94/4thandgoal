import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, mock } from "bun:test";
import "./sheet-jsdom";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./dialog";

afterEach(cleanup);

function renderDialog(onOpenChange: (open: boolean) => void) {
  render(
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent data-agent-test="probe">
        <DialogTitle>Wrapped</DialogTitle>
        <DialogDescription>The league deck</DialogDescription>
        <DialogClose aria-label="Close">x</DialogClose>
      </DialogContent>
    </Dialog>,
  );
}

describe("the dialog", () => {
  it("names the open content by its title and passes its props through", () => {
    renderDialog(() => {});
    const dialog = screen.getByRole("dialog", { name: "Wrapped" });
    expect(dialog.getAttribute("data-agent-test")).toBe("probe");
  });

  it("asks to close on the close part and on Esc", () => {
    const onOpenChange = mock((open: boolean) => open);
    renderDialog(onOpenChange);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Wrapped" }), { key: "Escape" });
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([false, false]);
  });
});
