/**
 * Label built on the ui-sdk Label. It is the one place the site imports the ui-sdk Label.
 * It renders a styled form label element, and it names the control that its `htmlFor` points at.
 * Use it when: a form field needs its label.
 * Do not use it when: the label opens a chapter or a card. Use `Label` in `site/parts/label.tsx`.
 */
"use client";

import * as React from "react";
import { Label as LabelPrimitive } from "@ui-sdk/react/label";
import { cn } from "../lib/utils";

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive>) {
  return (
    <LabelPrimitive
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
