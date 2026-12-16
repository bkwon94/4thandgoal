"use client";

import { useCallback, useEffect, useState } from "react";

export const LOAD_BEAT_MS = 700;

export const ANNOUNCEMENT_KEY_PREFIX = "cpc.announcement.";

const keyOf = (id: string) => `${ANNOUNCEMENT_KEY_PREFIX}${id}`;

function seen(id: string): boolean {
  try {
    return localStorage.getItem(keyOf(id)) === "seen";
  } catch {
    return false;
  }
}

function markSeen(id: string): void {
  try {
    localStorage.setItem(keyOf(id), "seen");
  } catch {}
}

function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function anotherSheetOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null;
}

export function useAnnouncement<T>({
  id,
  href,
  stops,
  read,
}: {
  id: string;
  href: string;
  stops: string;
  read: () => T | null;
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<T | null>(null);

  useEffect(() => {
    if (seen(id) || today() >= stops || window.location.pathname.startsWith(href)) return;
    const timer = window.setTimeout(() => {
      if (anotherSheetOpen()) return;
      const next = read();
      if (next === null) return;
      setData(next);
      setOpen(true);
    }, LOAD_BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [id, href, stops]);

  const dismiss = useCallback(() => {
    markSeen(id);
    setOpen(false);
  }, [id]);

  const follow = useCallback(() => markSeen(id), [id]);

  return { open, data, dismiss, follow };
}
