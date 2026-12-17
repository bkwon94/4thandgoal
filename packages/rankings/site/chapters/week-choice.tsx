"use client";

import { useEffect, useState } from "react";
import type { RankingsWeek } from "../schema/rankings-types";

export type WeekChoice = { week: RankingsWeek; choose: (week: number) => void };

const HASH = /^#week-(\d+)$/;

function weekFromHash(weeks: RankingsWeek[]): number | null {
  const match = HASH.exec(window.location.hash);
  if (!match) return null;
  const week = Number(match[1]);
  return weeks.some((entry) => entry.week === week) ? week : null;
}

export function useWeekChoice(weeks: RankingsWeek[]): WeekChoice {
  const last = weeks.at(-1)!;
  const [chosen, setChosen] = useState(last.week);

  useEffect(() => {
    const week = weekFromHash(weeks);
    if (week !== null) setChosen(week);
  }, [weeks]);

  function choose(week: number) {
    setChosen(week);
    window.history.replaceState(null, "", `#week-${week}`);
  }

  return { week: weeks.find((entry) => entry.week === chosen) ?? last, choose };
}
