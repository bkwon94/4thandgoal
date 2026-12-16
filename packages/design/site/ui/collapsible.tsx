/**
 * Collapsible primitive built on the ui-sdk Collapsible: a trigger that shows and hides one panel, which fades with a small rise.
 * It renders the root, the trigger, and the panel, and sets only the motion of the panel. `grow` opens the panel taller in place.
 * Use it when: one trigger shows and hides one panel, or grows its own content in place with no panel, such as a clamp.
 * Do not use it when: a card opens in place. Use `OpenCard`.
 */
"use client";

import * as React from "react";
import {
  Collapsible as Root,
  CollapsiblePanel as Panel,
  CollapsibleTrigger as Trigger,
  createCollapsibleController,
} from "@ui-sdk/react/collapsible";
import { cn } from "../lib/utils";

function Collapsible({ ...props }: React.ComponentProps<typeof Root>) {
  return <Root {...props} />;
}

function CollapsibleTrigger({ ...props }: React.ComponentProps<typeof Trigger>) {
  return <Trigger {...props} />;
}

const GROW =
  "grid grid-rows-[1fr] transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:grid-rows-[0fr] data-starting-style:grid-rows-[0fr] motion-reduce:transition-none";
const GROW_FOCUS =
  "transition-[opacity,filter] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-ending-style/grow:opacity-0 group-data-ending-style/grow:blur-[2px] group-data-starting-style/grow:opacity-0 group-data-starting-style/grow:blur-[2px] motion-reduce:transition-none";

function CollapsiblePanel({
  className,
  grow = false,
  children,
  ...props
}: React.ComponentProps<typeof Panel> & { grow?: boolean }) {
  if (grow) {
    return (
      <Panel keepMounted className={cn("group/grow", GROW, className)} {...props}>
        {(state) => (
          <div className="min-h-0 overflow-hidden">
            <div className={GROW_FOCUS}>
              {typeof children === "function" ? children(state) : children}
            </div>
          </div>
        )}
      </Panel>
    );
  }
  return (
    <Panel
      className={cn(
        "motion-safe:data-starting-style:translate-y-sp-1 motion-safe:data-ending-style:translate-y-sp-1 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:opacity-0 data-starting-style:opacity-0",
        className,
      )}
      {...props}
    >
      {children}
    </Panel>
  );
}

export { Collapsible, CollapsiblePanel, CollapsibleTrigger, createCollapsibleController };
