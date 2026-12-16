export type DeadlinePhase = "open" | "last-hours" | "closed" | "ended";

export type Deadline = { phase: DeadlinePhase; countdown: string | null };

export const PASSED_TEXT = "The trade deadline has passed";

const SECOND = 1000;
const HOUR = 3600 * SECOND;
const DAY = 24 * HOUR;
export const LAST_HOURS_MS = 3 * HOUR;
export const ENDS_AFTER_MS = DAY;

const two = (n: number) => String(n).padStart(2, "0");

function countdownOf(left: number, seconds: boolean): string {
  const unit = seconds ? SECOND : 60 * SECOND;
  const total = (Math.ceil(left / unit) * unit) / SECOND;
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (!seconds) return d > 0 ? `~${d}d ${h}h ${two(m)}m` : `~${h}h ${two(m)}m`;
  if (h > 0) return `~${h}h ${two(m)}m ${two(s)}s`;
  if (m > 0) return `~${m}m ${two(s)}s`;
  return `~${s}s`;
}

export function deadlineOf(now: number, lock: number): Deadline {
  const left = lock - now;
  if (left <= -ENDS_AFTER_MS) return { phase: "ended", countdown: null };
  if (left <= 0) return { phase: "closed", countdown: null };
  if (left < LAST_HOURS_MS) return { phase: "last-hours", countdown: countdownOf(left, true) };
  return { phase: "open", countdown: countdownOf(left, false) };
}
