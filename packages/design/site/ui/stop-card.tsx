/**
 * The Stop card of the Tour, built on the ui-sdk Popover: modal, with no trigger, always a popover and never a sheet.
 * It renders the root, the content, the title, and the line. The caller places the card itself.
 * Use it when: a step of the Tour points at one element.
 * Do not use it when: a popup opens from a trigger. Use `Popover`.
 */
"use client";

import * as React from "react";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle } from "@ui-sdk/react/popover";
import { cn } from "../lib/utils";

type StopCardProps = Omit<
  React.ComponentProps<typeof Popover>,
  "modal" | "presentation" | "dismissible"
>;

type StopCardDismissDetails = Parameters<NonNullable<StopCardProps["onDismissAttempt"]>>[0];
type StopCardDismissReason = StopCardDismissDetails["reason"];

type CloseWatcherLike = {
  addEventListener(type: "close", listener: (event: Event) => void): void;
  destroy(): void;
};
type CloseWatcherClass = new () => CloseWatcherLike;

const ESCAPE_CLOSE_MS = 100;

// WARNING: The ui-sdk popover sets no CloseWatcher, so Android Back needs this one, and Chromium also sends a close request after Escape.
function useBackAttempt(
  open: boolean | undefined,
  onDismissAttempt: StopCardProps["onDismissAttempt"],
) {
  const attempt = React.useRef(onDismissAttempt);
  React.useEffect(() => {
    attempt.current = onDismissAttempt;
  });
  React.useEffect(() => {
    const Watcher = (globalThis as { CloseWatcher?: CloseWatcherClass }).CloseWatcher;
    if (!open || typeof Watcher !== "function") return;
    let escapeAt = -Infinity;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") escapeAt = performance.now();
    };
    let watcher: CloseWatcherLike;
    try {
      watcher = new Watcher();
    } catch {
      return;
    }
    watcher.addEventListener("close", (event) => {
      if (performance.now() - escapeAt >= ESCAPE_CLOSE_MS)
        attempt.current?.({ reason: "back", event });
    });
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      watcher.destroy();
    };
  }, [open]);
}

function StopCard(props: StopCardProps) {
  useBackAttempt(props.open, props.onDismissAttempt);
  return <Popover modal presentation="popover" dismissible={false} {...props} />;
}

// WARNING: Browsers style a popover with margin, border, pad, and fill, and the ui-sdk positioner lags a moving hole, so the caller places it.
function StopCardContent({ className, ...props }: React.ComponentProps<typeof PopoverContent>) {
  return (
    <PopoverContent
      className={cn(
        "text-ink m-0 overflow-visible border-0 bg-transparent p-0 outline-none",
        className,
      )}
      {...props}
    />
  );
}

function StopCardTitle(props: React.ComponentProps<typeof PopoverTitle>) {
  return <PopoverTitle {...props} />;
}

function StopCardLine(props: React.ComponentProps<typeof PopoverDescription>) {
  return <PopoverDescription {...props} />;
}

export { StopCard, StopCardContent, StopCardLine, StopCardTitle };
export type { StopCardDismissDetails, StopCardDismissReason };
