/**
 * The Announcement: a bottom sheet on the shared Sheet that introduces a new feature once. From the top it holds the art
 * slot, the eyebrow, the title, one line, the link to the feature, and "Not now". The use fills the art and the copy.
 * Use it when: one new feature needs a one-time introduction.
 * Do not use it when: the sheet needs an answer from the reader. Use `Dialog`.
 */
"use client";

import { motion } from "framer-motion";
import { ArrowRightIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useMotionOff } from "../hooks/use-motion-off";
import { Sheet, SheetBackdrop, SheetClose, SheetContent, SheetGrip, SheetTitle } from "../ui/sheet";

export type AnnouncementCopy = {
  eyebrow: string;
  title: string;
  line: string;
  follow: string;
  dismiss: string;
};

const SMOOTH = [0.22, 1, 0.36, 1] as const;
const riseIn = (off: boolean, index: number) =>
  off
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.35, ease: SMOOTH, delay: 0.12 + index * 0.04 },
      };

export function Announcement({
  open,
  siteName,
  href,
  copy,
  art,
  onDismiss,
  onFollow,
  onSettled,
}: {
  open: boolean;
  siteName: string;
  href: string;
  copy: AnnouncementCopy;
  art: ReactNode;
  onDismiss: () => void;
  onFollow: () => void;
  onSettled?: () => void;
}) {
  const off = useMotionOff();
  // WARNING: The ui-sdk Drawer reports a drag-down close twice, so this ref lets each open send one dismiss.
  const closed = useRef(false);
  // WARNING: The ui-sdk Drawer runs no open and reports no stop for a sheet that mounts open, so the sheet mounts closed first.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (open) closed.current = false;
    setShown(open);
  }, [open]);
  return (
    <Sheet
      side="bottom"
      open={shown}
      onOpenChange={(next) => {
        if (next || closed.current) return;
        closed.current = true;
        onDismiss();
      }}
      onOpenChangeComplete={(next) => {
        if (next) onSettled?.();
      }}
      container={typeof document === "undefined" ? undefined : document.body}
    >
      <SheetBackdrop />
      <SheetContent
        initialFocus="content"
        aria-describedby="announcement-line"
        className="max-w-sheet rounded-t-hero border-rule bg-card shadow-sheet mx-auto flex max-h-[calc(100dvh-env(safe-area-inset-top)-var(--spacing-sp-6))] w-full flex-col border border-b-0"
      >
        <SheetGrip className="mt-sp-2 h-sp-1 w-sp-6" />
        <div className="gap-sp-4 px-sp-4 pt-sp-3 flex min-h-0 flex-col overflow-y-auto overscroll-contain">
          {art}
          <div className="gap-sp-1 px-sp-1 flex flex-col">
            <motion.span
              {...riseIn(off, 0)}
              className="text-meta tracking-caps text-accent-ink font-mono leading-tight font-bold uppercase"
            >
              <span className="sr-only">{`${siteName}: `}</span>
              {copy.eyebrow}
            </motion.span>
            <motion.div {...riseIn(off, 1)}>
              <SheetTitle className="text-score m-0 leading-tight font-bold tracking-tight text-balance">
                {copy.title}
              </SheetTitle>
            </motion.div>
            <motion.p
              {...riseIn(off, 2)}
              id="announcement-line"
              className="text-lead leading-body text-ink-2 m-0 text-pretty"
            >
              {copy.line}
            </motion.p>
          </div>
        </div>
        {/* oxlint-disable-next-line design/no-arbitrary-value -- the home bar of an iPhone needs the safe-area inset, which no token adds to a step */}
        <div className="gap-sp-1 px-sp-5 pt-sp-4 flex flex-none flex-col pb-[calc(var(--spacing-sp-2)+env(safe-area-inset-bottom))]">
          <a
            href={href}
            onClick={onFollow}
            className="press min-h-touch gap-sp-2 rounded-pill bg-accent px-sp-5 text-body text-on-dark focus-visible:outline-ink flex items-center justify-center leading-tight font-semibold no-underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {copy.follow}
            <ArrowRightIcon aria-hidden className="size-sp-4" strokeWidth={2.25} />
          </a>
          <SheetClose className="press min-h-touch rounded-pill px-sp-4 text-meta text-mute hover-fine:text-ink focus-visible:outline-ink flex items-center justify-center self-center leading-tight font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-2">
            {copy.dismiss}
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
