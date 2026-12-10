/**
 * Input built on the ui-sdk Input. It is the one place the site imports the ui-sdk Input, and it renders a styled text field.
 * Use it when: the reader types one line of text. A password field sets `type="password"`. `variant="plain"` keeps only the given classes.
 * Do not use it when: the reader picks from a list. Use `ToggleGroup`.
 */
"use client";

import * as React from "react";
import { Input as InputPrimitive } from "@ui-sdk/react/input";
import { cn } from "../lib/utils";

// The field keeps text-base, 16px, at every width. iOS Safari zooms the page into a field under 16px, also on an iPad,
// and it does not zoom back out on blur.
// variant="plain" is for a field that sits inside a styled box of its own, such as the pill of the ask box, so the
// border, the height, and the ring of the default look would draw a second box.
function Input({
  className,
  type,
  variant = "default",
  ...props
}: React.ComponentProps<typeof InputPrimitive> & { variant?: "default" | "plain" }) {
  if (variant === "plain") return <InputPrimitive type={type} className={className} {...props} />;
  return (
    <InputPrimitive
      type={type}
      className={cn(
        "border-input file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
