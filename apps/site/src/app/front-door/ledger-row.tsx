"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { OpenCard } from "@cpc/design/parts/open-card";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { VERY_SLOW, riseIn, staggerOf } from "./motion";

export function LedgerLabel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="text-meta tracking-caps text-mute m-0 truncate font-mono leading-tight uppercase"
    >
      {children}
    </p>
  );
}

export function LedgerRow({
  panelId,
  label,
  live,
  index,
  head,
  children,
}: {
  panelId: string;
  label: string;
  live: boolean;
  index: number;
  head: ReactNode;
  children: ReactNode;
}) {
  const off = useMotionOff();
  const motionProps = live
    ? riseIn(off, { text: true, delay: VERY_SLOW * 0.6 + staggerOf(index + 1) })
    : {};
  return (
    <motion.li aria-label={label} className="list-none" {...motionProps}>
      <OpenCard
        as="div"
        look="row"
        panelId={panelId}
        headClassName="border-b border-rule py-sp-2"
        head={
          <span className="gap-x-sp-3 grid grid-cols-[minmax(0,1fr)_auto] items-center">
            <span className="min-w-0">{head}</span>
            <ChevronDown aria-hidden className="oc-chevron size-sp-4 text-mute" strokeWidth={2} />
          </span>
        }
      >
        {children}
      </OpenCard>
    </motion.li>
  );
}
