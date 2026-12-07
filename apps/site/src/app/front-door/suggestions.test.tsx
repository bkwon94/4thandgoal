/**
 * Tests for the Suggestion chips of the dock: quiet placeholder chips hold the place of the chips until the browser
 * reads the day, so the dock never jumps when the chips land. A chip shows only a short name of its Topic: a first tap
 * shows the full name and the fact in the strip, and a second tap opens the Topic (decision 02). A press keeps the focus
 * in the ask box (ticket 37).
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, mock } from "bun:test";
import { Suggestions } from "./suggestions";

afterEach(() => cleanup());

const props = { facts: {}, moreOpen: false, onMore: () => {}, onPick: () => {} };

const FACTS = { week_recap: "You scored 80.11, 12th of 12", power_rankings: "6th, down 5" };

describe("Suggestions with Trades closed", () => {
  const all = {
    week_recap: "A recap",
    sell_high: "A sell",
    trade_ideas: "An offer",
    trade_check: "A check",
  };

  it("lists no trade Topic in More, and no chip for one (AT-6)", () => {
    render(
      <Suggestions
        picks={["week_recap", "trade_ideas"]}
        {...props}
        moreOpen
        facts={all}
        tradesClosed
      />,
    );
    const list = screen.getByRole("list", { name: "All Topics" });
    const names = within(list)
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    expect(names).toContain("Week recap: A recap");
    expect(names.join("|")).not.toMatch(/Trade|Sell high/);
    const group = screen.getByRole("group", { name: "Suggestions" });
    expect(within(group).queryByText("Trades")).toBeNull();
    expect(within(group).queryByText("Check")).toBeNull();
  });

  it("lists the trade Topics in More while trades are open", () => {
    render(<Suggestions picks={["week_recap"]} {...props} moreOpen facts={all} />);
    const list = screen.getByRole("list", { name: "All Topics" });
    expect(within(list).getByRole("button", { name: "Trade ideas: An offer" })).toBeTruthy();
    expect(within(list).getByRole("button", { name: "Sell high or buy low: A sell" })).toBeTruthy();
  });
});

describe("Suggestions", () => {
  it("shows each chip with only a short name of its Topic, in one row with More first (AT-42)", () => {
    render(<Suggestions picks={["week_recap", "power_rankings"]} {...props} facts={FACTS} />);
    const group = screen.getByRole("group", { name: "Suggestions" });
    expect(group.className).toContain("flex-nowrap");
    expect(group.className).not.toContain("flex-wrap");
    const [more, ...chips] = within(group).getAllByRole("button");
    expect(more.textContent).toBe("More");
    expect(chips.map((chip) => chip.textContent)).toEqual(["Recap", "Ranks"]);
    // A screen reader still hears the full name of the Topic and its fact.
    expect(chips[0].getAttribute("aria-label")).toBe("Week recap: You scored 80.11, 12th of 12");
  });

  it("shows the whole fact and Open on the first tap, and opens the Topic on the second tap (AT-43)", () => {
    const onPick = mock();
    render(
      <Suggestions
        picks={["week_recap", "power_rankings"]}
        {...props}
        facts={FACTS}
        onPick={onPick}
      />,
    );
    expect(screen.queryByRole("button", { name: "Open Week recap" })).toBeNull();
    const chip = screen.getByRole("button", { name: /^Week recap/ });
    fireEvent.click(chip);
    expect(onPick).not.toHaveBeenCalled();
    expect(chip.getAttribute("aria-expanded")).toBe("true");
    const strip = screen.getByRole("button", { name: "Open Week recap" });
    expect(strip.textContent).toContain("Week recap");
    expect(strip.textContent).toContain("You scored 80.11, 12th of 12");
    expect(strip.textContent).toContain("Open →");
    expect(document.getElementById(chip.getAttribute("aria-controls")!)!.contains(strip)).toBe(
      true,
    );
    // The strip opens as the panel of a ui-sdk Collapsible.
    expect(strip.closest("[data-slot='collapsible-panel']")).not.toBeNull();
    fireEvent.click(chip);
    expect(onPick).toHaveBeenCalledWith("week_recap");
  });

  it("opens the More panel as a ui-sdk Collapsible that More controls", () => {
    render(<Suggestions picks={["week_recap"]} {...props} facts={FACTS} moreOpen />);
    const more = screen.getByRole("button", { name: "More" });
    expect(more.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById(more.getAttribute("aria-controls")!)!;
    expect(panel.getAttribute("data-slot")).toBe("collapsible-panel");
    expect(within(panel).getByRole("list", { name: "All Topics" })).toBeTruthy();
  });

  it("opens the Topic on a tap on the strip", () => {
    const onPick = mock();
    render(<Suggestions picks={["week_recap"]} {...props} facts={FACTS} onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: /^Week recap/ }));
    fireEvent.click(screen.getByRole("button", { name: "Open Week recap" }));
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith("week_recap");
  });

  it("moves the strip to the fact of another chip on its tap, and opens no Topic (AT-44)", async () => {
    const onPick = mock();
    render(
      <Suggestions
        picks={["week_recap", "power_rankings"]}
        {...props}
        facts={FACTS}
        onPick={onPick}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Week recap/ }));
    const rankings = screen.getByRole("button", { name: /^Power rankings/ });
    fireEvent.click(rankings);
    expect(onPick).not.toHaveBeenCalled();
    expect(rankings.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: /^Week recap/ }).getAttribute("aria-expanded")).toBe(
      "false",
    );
    const strip = screen.getByRole("button", { name: "Open Power rankings" });
    await waitFor(() => expect(strip.textContent).not.toContain("You scored"));
    expect(strip.textContent).toContain("6th, down 5");
  });

  it("closes the strip when More opens", async () => {
    const { rerender } = render(<Suggestions picks={["week_recap"]} {...props} facts={FACTS} />);
    fireEvent.click(screen.getByRole("button", { name: /^Week recap/ }));
    expect(screen.getByRole("button", { name: "Open Week recap" })).toBeTruthy();
    rerender(<Suggestions picks={["week_recap"]} {...props} facts={FACTS} moreOpen />);
    // The strip fades out on --duration-quick, then leaves.
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Open Week recap" })).toBeNull(),
    );
  });

  it("shows 3 quiet placeholder chips, hidden from a screen reader, while the picks are not in", () => {
    render(<Suggestions picks={null} {...props} />);
    const group = screen.getByRole("group", { name: "Suggestions" });
    expect(within(group).getByRole("button", { name: "More" })).toBeTruthy();
    const holders = group.querySelectorAll("[data-placeholder]");
    expect(holders).toHaveLength(3);
    for (const holder of holders) expect(holder.closest("[aria-hidden]")).not.toBeNull();
    expect(group.getAttribute("aria-busy")).toBe("true");
  });

  it("shows no placeholder once the picks land", () => {
    render(
      <Suggestions picks={["week_recap"]} {...props} facts={{ week_recap: "You won by 12" }} />,
    );
    const group = screen.getByRole("group", { name: "Suggestions" });
    expect(group.querySelectorAll("[data-placeholder]")).toHaveLength(0);
    expect(group.getAttribute("aria-busy")).toBeNull();
  });

  /* A press that takes the focus blurs the ask box. The keyboard closes, the dock moves, and the click lands on the page,
     so the first tap would do nothing (ticket 37). fireEvent returns false when a handler cancels the default. */
  it("keeps the focus in the ask box while the thumb presses a chip, More, or a row of More", () => {
    render(
      <Suggestions
        picks={["week_recap"]}
        {...props}
        moreOpen
        facts={{ week_recap: "You won by 12" }}
      />,
    );
    const group = screen.getByRole("group", { name: "Suggestions" });
    expect(fireEvent.mouseDown(within(group).getByRole("button", { name: /You won by 12/ }))).toBe(
      false,
    );
    expect(fireEvent.mouseDown(within(group).getByRole("button", { name: "More" }))).toBe(false);
    const list = screen.getByRole("list", { name: "All Topics" });
    expect(fireEvent.mouseDown(within(list).getByRole("button", { name: /You won by 12/ }))).toBe(
      false,
    );
  });

  it("closes the keyboard after a row of More or the second tap on a chip acts", () => {
    const onPick = mock();
    const { rerender } = render(
      <>
        <input aria-label="Ask a question" />
        <Suggestions
          picks={["week_recap"]}
          {...props}
          moreOpen
          onPick={onPick}
          facts={{ week_recap: "You won by 12" }}
        />
      </>,
    );
    const field = screen.getByRole("textbox");
    field.focus();
    fireEvent.click(
      within(screen.getByRole("list", { name: "All Topics" })).getByRole("button", {
        name: /You won by 12/,
      }),
    );
    expect(document.activeElement, "the field gives up the focus").not.toBe(field);
    rerender(
      <>
        <input aria-label="Ask a question" />
        <Suggestions
          picks={["week_recap"]}
          {...props}
          onPick={onPick}
          facts={{ week_recap: "You won by 12" }}
        />
      </>,
    );
    const chip = within(screen.getByRole("group", { name: "Suggestions" })).getByRole("button", {
      name: /You won by 12/,
    });
    field.focus();
    fireEvent.click(chip);
    // The first tap only shows the fact, so the keyboard stays open, as it does for More.
    expect(document.activeElement).toBe(field);
    fireEvent.click(chip);
    expect(document.activeElement, "the field gives up the focus").not.toBe(field);
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it("keeps the keyboard open after More acts", () => {
    render(
      <>
        <input aria-label="Ask a question" />
        <Suggestions picks={["week_recap"]} {...props} facts={{ week_recap: "You won by 12" }} />
      </>,
    );
    const field = screen.getByRole("textbox");
    field.focus();
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    expect(document.activeElement).toBe(field);
  });
});
