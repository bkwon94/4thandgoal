"use client";

import { useEffect, useState } from "react";
import { type Deadline, deadlineOf } from "./deadline";

// WARNING: The Next.js static export renders at build time, so the deadline stays null until the first browser tick, or hydration shows a stale time.
export function useDeadline(lock: number | null | undefined): Deadline | null {
  const [deadline, setDeadline] = useState<Deadline | null>(null);
  useEffect(() => {
    if (lock === null || lock === undefined) {
      setDeadline(null);
      return;
    }
    const tick = () =>
      setDeadline((last) => {
        const next = deadlineOf(Date.now(), lock);
        return last !== null && last.phase === next.phase && last.countdown === next.countdown
          ? last
          : next;
      });
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lock]);
  return deadline;
}
