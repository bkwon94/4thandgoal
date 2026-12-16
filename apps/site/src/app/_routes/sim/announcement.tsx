"use client";

import { useEffect, useRef } from "react";
import { Announcement } from "@cpc/design/parts/announcement";
import type { PreviewData } from "@cpc/sim/announcement/preview";
import { SimPreview } from "@cpc/sim/announcement/sim-preview";
import { getYourTeam } from "@/app/front-door/your-team-store";
import { useAnnouncement } from "@/app/use-announcement";

export const SIM_ANNOUNCEMENT = {
  id: "the-race-2026",
  release: "2026-11-24",
  stops: "2026-12-01",
} as const;

const COPY = {
  eyebrow: "New: The Race",
  title: "The Race is on",
  line: "See what you need each week, and who to root for.",
  follow: "Open The Race",
  dismiss: "Not now",
};

export function SimAnnouncement({
  data,
  siteName,
  href,
}: {
  data: PreviewData;
  siteName: string;
  href: string;
}) {
  const keptAtLoad = useRef<number | null>(null);
  useEffect(() => {
    keptAtLoad.current = getYourTeam();
  }, []);
  const {
    open,
    data: you,
    dismiss,
    follow,
  } = useAnnouncement({
    id: SIM_ANNOUNCEMENT.id,
    href,
    stops: SIM_ANNOUNCEMENT.stops,
    read: () => {
      if (keptAtLoad.current === null) return null;
      const kept = getYourTeam();
      return kept !== null && data.rows.some((row) => row.id === kept) ? kept : null;
    },
  });
  if (you === null) return null;
  return (
    <Announcement
      open={open}
      siteName={siteName}
      href={href}
      copy={COPY}
      art={<SimPreview data={data} you={you} />}
      onDismiss={dismiss}
      onFollow={follow}
    />
  );
}
