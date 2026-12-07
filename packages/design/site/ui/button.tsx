/**
 * The site Button, built on the ui-sdk Button. It exports the component and its cva variants.
 * Use it when: you need a pressable action. `variant="plain"` keeps only the given className, and `pending` marks an async action.
 * Do not use it when: the element is a link to a page. Use a plain `<a>`.
 */
"use client";

import * as React from "react";
import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/utils";

const buttonVariants = cva(
  "group/button focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,opacity,transform] outline-none select-none focus-visible:ring-3 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input",
        secondary:
          // oxlint-disable-next-line design/no-arbitrary-value -- the shadcn hover mixes the shadcn names --secondary and --foreground
          "bg-secondary text-secondary-foreground aria-expanded:bg-secondary aria-expanded:text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
        // The Button skips cva for plain, so this empty value only lets the type accept the name.
        plain: "",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-md px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        // oxlint-disable-next-line design/no-arbitrary-value -- the shadcn small size keeps its own font size
        sm: "h-7 gap-1 rounded-md px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-md in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-md in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = Omit<React.ComponentProps<typeof ButtonPrimitive>, "className"> &
  VariantProps<typeof buttonVariants> & {
    className?: string;
    /* Marks an async action: a Promise that onClick returns keeps the button pending until it settles. */
    pending?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  pending = false,
  onClick,
  ...props
}: ButtonProps) {
  // The ui-sdk Button goes pending on each Promise that onClick returns. Without pending, the press drops the Promise,
  // so a sync action whose handler happens to return a Promise stays pressable.
  const press: ButtonProps["onClick"] =
    pending || !onClick
      ? onClick
      : (event, details) => {
          void onClick(event, details);
        };
  // A plain button keeps its own look: a site button that sets each of its classes gets no shadcn base, variant, or
  // size class to fight with.
  return (
    <ButtonPrimitive
      className={variant === "plain" ? className : cn(buttonVariants({ variant, size, className }))}
      onClick={press}
      {...props}
    />
  );
}

export { Button, buttonVariants };
