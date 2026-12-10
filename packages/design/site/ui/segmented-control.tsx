/**
 * Segmented control built on the ui-sdk SegmentedControl: the root, the sliding indicator, and the items.
 * It is the one place the site imports the ui-sdk SegmentedControl. The items split the full width in equal parts.
 * Use it when: the reader picks one of two to four modes of one view, and the pill slides to the pick.
 * Do not use it when: each choice toggles on its own, or the choices are many. Use `ToggleGroup` or `Select`.
 * `look="bare"` drops the pill look of each part, so a part with its own look, such as a step bar, keeps only the behavior.
 */
"use client";

import * as React from "react";
import {
  createSegmentedControlController,
  SegmentedControl as SdkSegmentedControl,
  SegmentedControlIndicator as SdkSegmentedControlIndicator,
  SegmentedControlItem as SdkSegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { cn } from "../lib/utils";

// light sits on the page or a card. dark sits on the band color of a hero, which stays dark in both themes.
type Tone = "light" | "dark";

// pill is the look of the site. bare gives each part only the classes that its caller passes.
type Look = "pill" | "bare";

// The root shares its look with the indicator and the items, so a caller sets it once.
const LookContext = React.createContext<Look>("pill");

// The root names its tone in data-tone, so the indicator and each item read it through the seg group.
function SegmentedControl<T extends string = string>({
  className,
  tone = "light",
  look = "pill",
  ...props
}: React.ComponentProps<typeof SdkSegmentedControl<T>> & { tone?: Tone; look?: Look }) {
  return (
    <LookContext.Provider value={look}>
      <SdkSegmentedControl<T>
        data-tone={tone}
        className={
          look === "bare"
            ? className
            : cn(
                "group/seg gap-sp-1 rounded-pill p-sp-1 relative isolate flex w-full",
                tone === "dark" ? "bg-chip-dark" : "bg-raised",
                className,
              )
        }
        {...props}
      />
    </LookContext.Provider>
  );
}

// The pill slides as the tabs sliding recipe of transitions.dev: 250 ms with the brand ease-out. Reduced motion jumps it.
function SegmentedControlIndicator({
  className,
  ...props
}: React.ComponentProps<typeof SdkSegmentedControlIndicator>) {
  const look = React.useContext(LookContext);
  return (
    <SdkSegmentedControlIndicator
      className={
        look === "bare"
          ? className
          : cn(
              "rounded-pill bg-card shadow-ask group-data-[tone=dark]/seg:bg-on-dark absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) transition-[left,width] duration-250 ease-(--ease-out) group-data-[tone=dark]/seg:shadow-none motion-reduce:transition-none",
              className,
            )
      }
      {...props}
    />
  );
}

// basis-0 with flex-1 gives each item the same width whatever its label, so two items make two equal halves.
// A disabled unchecked item fades to 75%, not lower: on the dark tone, 60% put its text at 3.97:1 on the chip, under 4.5:1.
function SegmentedControlItem({
  className,
  ...props
}: React.ComponentProps<typeof SdkSegmentedControlItem>) {
  const look = React.useContext(LookContext);
  return (
    <SdkSegmentedControlItem
      className={
        look === "bare"
          ? className
          : cn(
              "press min-h-touch rounded-pill px-sp-2 text-row text-mute focus-visible:outline-accent data-[checked]:text-ink group-data-[tone=dark]/seg:text-on-dark-2 group-data-[tone=dark]/seg:data-[checked]:text-band flex min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center font-bold whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 data-[disabled]:cursor-not-allowed data-[disabled]:data-[unchecked]:opacity-75",
              className,
            )
      }
      {...props}
    />
  );
}

// The controller focuses or checks an item from outside, such as a switch that a new hero mounts in place of the old one.
export {
  createSegmentedControlController,
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
};
