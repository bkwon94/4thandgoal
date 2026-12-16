/**
 * Sheet primitive built on the ui-sdk Drawer. It is the one place the site imports ui-sdk.
 * It renders the root, trigger, backdrop, content, grip, title, and close parts of an edge sheet.
 * Use it when: a panel comes in from an edge and the reader drags it closed.
 * Do not use it when: the panel is a centered modal. Use `Dialog`.
 */
"use client";

import * as React from "react";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import { cn } from "../lib/utils";

function Sheet({ ...props }: React.ComponentProps<typeof Drawer>) {
  return <Drawer {...props} />;
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof DrawerTrigger>) {
  return <DrawerTrigger {...props} />;
}

// WARNING: Browsers give a popover a size, margin, border, and pad, so the backdrop class resets each one.
function SheetBackdrop({ className, ...props }: React.ComponentProps<typeof DrawerBackdrop>) {
  return (
    <DrawerBackdrop
      className={cn(
        "bg-scrim fixed inset-0 z-50 m-0 size-auto max-h-none max-w-none border-0 p-0",
        className,
      )}
      {...props}
    />
  );
}

// WARNING: axe gives an incomplete contrast result for text in a box with a large pseudo-element, so the bleed is a child element.
function SheetContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DrawerContent>) {
  return (
    <DrawerContent
      className={cn(
        "group/sheet border-rule bg-page text-ink data-[side=top]:rounded-b-card data-[side=top]:shadow-drop relative outline-none data-[side=top]:border-b",
        className,
      )}
      {...props}
    >
      {typeof children === "function" ? (
        (state) => (
          <>
            {sheetBleed}
            {children(state)}
          </>
        )
      ) : (
        <>
          {sheetBleed}
          {children}
        </>
      )}
    </DrawerContent>
  );
}

// WARNING: ui-sdk owns data-slot on its parts, so the grip and the bleed carry data-name.
const sheetBleed = (
  <div
    aria-hidden
    data-name="sheet-bleed"
    className="pointer-events-none absolute -inset-x-px hidden h-[6rem] bg-inherit group-data-[side=bottom]/sheet:top-full group-data-[side=bottom]/sheet:block group-data-[side=top]/sheet:bottom-full group-data-[side=top]/sheet:block"
  />
);

function SheetGrip({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      data-name="sheet-grip"
      className={cn("rounded-pill bg-rule mx-auto h-1.5 w-10 flex-none", className)}
      {...props}
    />
  );
}

function SheetTitle({ ...props }: React.ComponentProps<typeof DrawerTitle>) {
  return <DrawerTitle {...props} />;
}

function SheetClose({ ...props }: React.ComponentProps<typeof DrawerClose>) {
  return <DrawerClose {...props} />;
}

export { Sheet, SheetBackdrop, SheetClose, SheetContent, SheetGrip, SheetTitle, SheetTrigger };
