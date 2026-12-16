"use client";

import { XIcon } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import {
  Sheet as SharedSheet,
  SheetBackdrop,
  SheetClose,
  SheetContent,
  SheetGrip,
  SheetTitle,
} from "@cpc/design/ui/sheet";

type SheetProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

export function Sheet({ open, title, onClose, children, footer }: SheetProps) {
  const asked = useRef(false);
  useEffect(() => {
    asked.current = false;
  }, [open]);
  return (
    <SharedSheet
      side="bottom"
      open={open}
      onOpenChange={(next) => {
        // WARNING: The ui-sdk Drawer calls onOpenChange twice for one drag close, so the ref guard keeps onClose to one call.
        if (!next && !asked.current) {
          asked.current = true;
          onClose();
        }
      }}
      container={typeof document === "undefined" ? undefined : document.body}
    >
      <SheetBackdrop />
      <SheetContent className="max-w-page rounded-t-hero border-rule bg-page pb-door-safe mx-auto flex max-h-[85dvh] w-full flex-col border border-b-0">
        <SheetGrip className="mt-sp-2 h-sp-1 w-sp-6" />
        <div className="gap-sp-3 px-sp-4 pt-sp-3 flex items-center justify-between">
          <SheetTitle className="text-stat leading-stat m-0 min-w-0 truncate font-bold">
            {title}
          </SheetTitle>
          <SheetClose
            aria-label="Close"
            className="press -mr-sp-2 size-touch rounded-pill text-mute hover-fine:text-ink focus-visible:outline-accent grid flex-none cursor-pointer place-items-center focus-visible:outline-2"
          >
            <XIcon aria-hidden="true" className="size-sp-5" />
          </SheetClose>
        </div>
        <div className="gap-sp-3 px-sp-4 py-sp-3 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain *:shrink-0">
          {children}
        </div>
        {footer && <div className="border-rule px-sp-4 py-sp-3 border-t">{footer}</div>}
      </SheetContent>
    </SharedSheet>
  );
}
