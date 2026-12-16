"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";

const HOLD_MS = 2500;
const SWAP_MS = 150;
const GAP_MS = 50;
export const LINE_SWAP_MS = SWAP_MS + GAP_MS;
const SCROLL_DELAY_MS = 600;
const SCROLL_MS = 1300;

function lineIndex(tick: number, count: number): number {
  return tick < count ? tick : 1 + ((tick - 1) % (count - 1));
}

export function StageLines({ lines }: { lines: string[] }) {
  const off = useMotionOff();
  const [tick, setTick] = useState(0);
  const [leaving, setLeaving] = useState<{ tick: number; text: string; over: number } | null>(null);
  const [fit, setFit] = useState({ tick: 0, over: 0 });
  const over = fit.tick === tick ? fit.over : 0;
  const overRef = useRef(0);
  overRef.current = over;
  const box = useRef<HTMLSpanElement>(null);
  const live = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const room = box.current?.clientWidth ?? 0;
    const width = live.current?.scrollWidth ?? 0;
    setFit({ tick, over: off ? 0 : Math.max(0, Math.ceil(width - room)) });
  }, [tick, off]);
  const [entered, setEntered] = useState(true);

  const driven = lines.length === 1;
  const [drivenText, setDrivenText] = useState(lines[0]);
  useLayoutEffect(() => {
    if (!driven || lines[0] === drivenText) return;
    if (!off) {
      setLeaving({ tick, text: drivenText, over: overRef.current });
      setEntered(false);
    }
    setDrivenText(lines[0]);
    setTick(tick + 1);
  }, [driven, lines, drivenText, tick, off]);

  useEffect(() => {
    if (driven) return;
    const hold = setTimeout(() => {
      if (!off) {
        setLeaving({ tick, text: lines[lineIndex(tick, lines.length)], over: overRef.current });
        setEntered(false);
      }
      setTick(tick + 1);
    }, HOLD_MS);
    return () => clearTimeout(hold);
  }, [tick, lines, off, driven]);

  useEffect(() => {
    if (entered) return;
    const release = setTimeout(() => setEntered(true), GAP_MS);
    return () => clearTimeout(release);
  }, [entered]);

  useEffect(() => {
    if (!leaving) return;
    const gone = setTimeout(() => setLeaving(null), SWAP_MS + GAP_MS);
    return () => clearTimeout(gone);
  }, [leaving]);

  const text = driven ? drivenText : lines[lineIndex(tick, lines.length)];
  const longest = driven ? drivenText : lines.reduce((a, b) => (b.length > a.length ? b : a), "");
  const state = off ? " is-still" : entered ? "" : " is-enter-start";
  const scroll =
    over > 0
      ? ({
          "--think-scroll": `-${over}px`,
          "--think-scroll-delay": `${SCROLL_DELAY_MS}ms`,
          "--think-scroll-time": `${SCROLL_MS}ms`,
        } as CSSProperties)
      : undefined;
  return (
    <span
      ref={box}
      aria-hidden="true"
      className={`t-think text-body leading-body${off ? " is-still" : ""}`}
    >
      <span className="t-think-sizer">{longest}</span>
      {leaving && (
        <span
          key={leaving.tick}
          className="t-think-text is-exit"
          data-text={leaving.text}
          style={leaving.over > 0 ? { translate: `-${leaving.over}px 0` } : undefined}
        >
          {leaving.text}
        </span>
      )}
      <span
        ref={live}
        key={tick}
        className={`t-think-text${state}${over > 0 ? " is-scroll" : ""}`}
        data-text={text}
        data-mesh-skip={off ? "" : undefined}
        style={scroll}
      >
        {text}
      </span>
    </span>
  );
}
