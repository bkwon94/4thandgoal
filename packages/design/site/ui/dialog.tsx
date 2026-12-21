/**
 * Dialog built on the ui-sdk Dialog: the root, the content, the title, the description, and the close part.
 * It is the one place the site imports the ui-sdk Dialog. The content opens in the top layer, holds the focus, and closes on Esc.
 * Use it when: a layer covers the whole page and owns the keys until it closes, such as the story player of Wrapped.
 * Do not use it when: a panel comes in from an edge and the reader drags it closed. Use `Sheet`.
 */
"use client";

import * as React from "react";
import {
  Dialog as SdkDialog,
  DialogClose as SdkDialogClose,
  DialogContent as SdkDialogContent,
  DialogDescription as SdkDialogDescription,
  DialogTitle as SdkDialogTitle,
} from "@ui-sdk/react/dialog";
import { cn } from "../lib/utils";

function Dialog(props: React.ComponentProps<typeof SdkDialog>) {
  return <SdkDialog {...props} />;
}

// WARNING: Browsers give a modal dialog a size, margin, border, and pad, so the content class resets each one.
function DialogContent({ className, ...props }: React.ComponentProps<typeof SdkDialogContent>) {
  return (
    <SdkDialogContent
      className={cn("m-0 size-auto max-h-none max-w-none border-0 p-0", className)}
      {...props}
    />
  );
}

function DialogTitle(props: React.ComponentProps<typeof SdkDialogTitle>) {
  return <SdkDialogTitle {...props} />;
}

function DialogDescription(props: React.ComponentProps<typeof SdkDialogDescription>) {
  return <SdkDialogDescription {...props} />;
}

function DialogClose(props: React.ComponentProps<typeof SdkDialogClose>) {
  return <SdkDialogClose {...props} />;
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle };
