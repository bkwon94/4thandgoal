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

type Tone = "light" | "dark";

type Look = "pill" | "bare";

const LookContext = React.createContext<Look>("pill");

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

export {
  createSegmentedControlController,
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
};
