// WARNING: bun:test fake timers drop pending timers at the end and Framer Motion parts stall, so this clock fakes timers and leaves setImmediate real.
import { setSystemTime, spyOn } from "bun:test";

export function fakeClock() {
  let now = 0;
  let lastId = 0;
  let base: number | null = null;
  const pending = new Map<number, { at: number; every: number | null; run: () => void }>();
  const add = (run: () => void, delay: number, every: number | null) => {
    lastId += 1;
    pending.set(lastId, { at: now + delay, every, run });
    return lastId;
  };
  const drop = (id: number) => void pending.delete(id);
  const moveDate = () => {
    if (base !== null) setSystemTime(new Date(base + now));
  };
  spyOn(globalThis, "setTimeout").mockImplementation(((run: () => void, delay = 0) =>
    add(run, delay, null)) as unknown as typeof setTimeout);
  spyOn(globalThis, "setInterval").mockImplementation(((run: () => void, delay = 0) =>
    add(run, delay, Math.max(delay, 1))) as unknown as typeof setInterval);
  spyOn(globalThis, "clearTimeout").mockImplementation(drop as unknown as typeof clearTimeout);
  spyOn(globalThis, "clearInterval").mockImplementation(drop as unknown as typeof clearInterval);
  return {
    setTime(at: Date) {
      base = at.getTime() - now;
      moveDate();
    },
    advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = [...pending]
          .filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        const [id, timer] = due;
        now = timer.at;
        if (timer.every === null) pending.delete(id);
        else timer.at = now + timer.every;
        moveDate();
        timer.run();
      }
      now = end;
      moveDate();
    },
  };
}
