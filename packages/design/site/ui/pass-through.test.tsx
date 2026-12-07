/**
 * Tests that each Wrapper of the ui folder passes `aria-label` and `data-agent-test` to the element with the role.
 * A later agent spec reads both, so each Wrapper has one test here.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
// The jsdom stand-ins that the Drawer and the popover need.
import "./sheet-jsdom";
import { BarChart, BarChartBar } from "./bar-chart";
import { Checkbox, CheckboxGroup } from "./checkbox";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible";
import { Field, FieldLabel } from "./field";
import { Input } from "./input";
import { Label } from "./label";
import { Radio, RadioGroup } from "./radio";
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from "./scroll-area";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control";
import { Sheet, SheetContent, SheetTitle } from "./sheet";
import { StopCard, StopCardContent, StopCardTitle } from "./stop-card";
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "./tabs";
import { Toggle, ToggleGroup } from "./toggle-group";

afterEach(cleanup);

const agent = { "data-agent-test": "probe" };

function expectPassThrough(element: HTMLElement, name: string) {
  expect(element.getAttribute("aria-label")).toBe(name);
  expect(element.getAttribute("data-agent-test")).toBe("probe");
}

describe("the pass-through of each Wrapper", () => {
  it("label", () => {
    render(
      <Label aria-label="Passphrase label" {...agent}>
        Passphrase
      </Label>,
    );
    // A label has no ARIA role, so the test reads the label element itself.
    expectPassThrough(screen.getByText("Passphrase").closest("label")!, "Passphrase label");
  });

  it("input", () => {
    render(<Input aria-label="Passphrase" {...agent} />);
    expectPassThrough(screen.getByRole("textbox", { name: "Passphrase" }), "Passphrase");
  });

  it("radio", () => {
    render(
      <RadioGroup aria-label="Your team" {...agent}>
        <Radio value="1" aria-label="Alpha" {...agent} />
      </RadioGroup>,
    );
    expectPassThrough(screen.getByRole("radiogroup", { name: "Your team" }), "Your team");
    expectPassThrough(screen.getByRole("radio", { name: "Alpha" }), "Alpha");
  });

  it("checkbox", () => {
    render(
      <CheckboxGroup aria-label="Players" {...agent}>
        <Checkbox value="p1" aria-label="Josh Allen" {...agent} />
      </CheckboxGroup>,
    );
    expectPassThrough(screen.getByRole("group", { name: "Players" }), "Players");
    expectPassThrough(screen.getByRole("checkbox", { name: "Josh Allen" }), "Josh Allen");
  });

  it("field", () => {
    render(
      <Field aria-label="Passphrase field" {...agent}>
        <FieldLabel>Passphrase</FieldLabel>
        <Input />
      </Field>,
    );
    // A field has no ARIA role, so the test reads the root of the field around the named textbox.
    const field = screen
      .getByRole("textbox", { name: "Passphrase" })
      .closest('[data-slot="field"]');
    expectPassThrough(field as HTMLElement, "Passphrase field");
  });

  it("collapsible", () => {
    render(
      <Collapsible>
        <CollapsibleTrigger aria-label="Paths" {...agent}>
          More
        </CollapsibleTrigger>
        <CollapsiblePanel>Each path</CollapsiblePanel>
      </Collapsible>,
    );
    expectPassThrough(screen.getByRole("button", { name: "Paths" }), "Paths");
  });

  it("scroll-area", () => {
    render(
      <ScrollArea>
        <ScrollAreaViewport role="region" aria-label="Week list" {...agent}>
          <ScrollAreaContent>Week 1</ScrollAreaContent>
        </ScrollAreaViewport>
      </ScrollArea>,
    );
    expectPassThrough(screen.getByRole("region", { name: "Week list" }), "Week list");
  });

  it("segmented-control", () => {
    render(
      <SegmentedControl aria-label="Mode" defaultValue="grade" {...agent}>
        <SegmentedControlItem value="grade">Grade a trade</SegmentedControlItem>
        <SegmentedControlItem value="find">Find a trade</SegmentedControlItem>
      </SegmentedControl>,
    );
    expectPassThrough(screen.getByRole("radiogroup", { name: "Mode" }), "Mode");
  });

  it("sheet", () => {
    render(
      <Sheet side="top" open>
        <SheetContent aria-label="Site menu" {...agent}>
          <SheetTitle>Menu</SheetTitle>
        </SheetContent>
      </Sheet>,
    );
    // The title names the dialog through aria-labelledby, which wins over aria-label, so the test finds it by its title.
    expectPassThrough(screen.getByRole("dialog", { name: "Menu" }), "Site menu");
  });

  it("stop-card", async () => {
    render(
      <StopCard open>
        <StopCardContent aria-label="First Stop" {...agent}>
          <StopCardTitle>A Stop</StopCardTitle>
        </StopCardContent>
      </StopCard>,
    );
    expectPassThrough(await screen.findByRole("dialog", { name: "A Stop" }), "First Stop");
  });

  it("toggle-group", () => {
    render(
      <ToggleGroup aria-label="Positions" {...agent}>
        <Toggle value="qb" aria-label="Quarterbacks" {...agent}>
          QB
        </Toggle>
      </ToggleGroup>,
    );
    expectPassThrough(screen.getByRole("group", { name: "Positions" }), "Positions");
    expectPassThrough(screen.getByRole("button", { name: "Quarterbacks" }), "Quarterbacks");
  });

  it("tabs", () => {
    render(
      <Tabs defaultValue="mine">
        <TabsList aria-label="The sides" {...agent}>
          <TabsTab value="mine" aria-label="Your Team" {...agent}>
            Mine
          </TabsTab>
          <TabsIndicator />
        </TabsList>
        <TabsPanel value="mine">Each read</TabsPanel>
      </Tabs>,
    );
    expectPassThrough(screen.getByRole("tablist", { name: "The sides" }), "The sides");
    expectPassThrough(screen.getByRole("tab", { name: "Your Team" }), "Your Team");
  });

  it("bar-chart", () => {
    render(
      <BarChart aria-label="Odds" {...agent}>
        <BarChartBar value="Lil Fridge">Lil Fridge</BarChartBar>
      </BarChart>,
    );
    expectPassThrough(screen.getByRole("group", { name: "Odds" }), "Odds");
  });
});
