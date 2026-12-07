/**
 * Popover primitive built on the ui-sdk Popover: a popup that a trigger opens, placed next to the trigger in the top layer.
 * It renders the root, the trigger, the content with its scale and fade, the title, the description, and the close part.
 * Use it when: a popup opens from a trigger and sits next to it.
 * Do not use it when: the popup is a stop of the Tour. Use `StopCard`.
 */
"use client";

import * as React from "react";
import {
  Popover as Root,
  PopoverClose as Close,
  PopoverContent as Content,
  PopoverDescription as Description,
  PopoverTitle as Title,
  PopoverTrigger as Trigger,
} from "@ui-sdk/react/popover";
import { cn } from "../lib/utils";

function Popover({ ...props }: React.ComponentProps<typeof Root>) {
  return <Root {...props} />;
}

function PopoverTrigger({ ...props }: React.ComponentProps<typeof Trigger>) {
  return <Trigger {...props} />;
}

// The content is a browser popover, so the class drops the margin and the border that a browser gives one.
// It grows out of its trigger: a fade and a scale from 0.95 over 160 ms on --ease-out, and it leaves along the same path
// in 100 ms, so a back-out feels instant. Motion is scale and opacity only (ADR 0024). Reduced motion turns each
// transition off, so the popover opens and closes at once.
// A popover that flips above its trigger takes its place from its bottom edge, so a height with a fraction of a pixel puts
// its top and its text between pixels. The height rounds to a whole pixel, so the text lands on the pixel grid.
function PopoverContent({ className, ...props }: React.ComponentProps<typeof Content>) {
  return (
    <Content
      className={cn(
        "bg-popover text-popover-foreground ring-foreground/10 m-0 flex [height:calc-size(auto,round(size,1px))] w-72 origin-(--transform-origin) flex-col gap-2.5 rounded-lg border-0 p-2.5 text-sm shadow-md ring-1 outline-hidden",
        "transition-[opacity,scale] duration-160 ease-(--ease-out) data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:opacity-0 motion-safe:data-ending-style:scale-95 motion-safe:data-starting-style:scale-95 motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

function PopoverClose({ ...props }: React.ComponentProps<typeof Close>) {
  return <Close {...props} />;
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cn("flex flex-col gap-0.5 text-sm", className)}
      {...props}
    />
  );
}

function PopoverTitle({ className, ...props }: React.ComponentProps<typeof Title>) {
  return <Title className={cn("font-medium", className)} {...props} />;
}

function PopoverDescription({ className, ...props }: React.ComponentProps<typeof Description>) {
  return <Description className={cn("text-muted-foreground", className)} {...props} />;
}

export {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};
