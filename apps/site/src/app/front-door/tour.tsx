"use client";

import { Button } from "@cpc/design/ui/button";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { LOAD_BEAT_MS } from "@/app/use-announcement";
import {
  StopCard,
  StopCardContent,
  StopCardLine,
  StopCardTitle,
  type StopCardDismissReason,
} from "@cpc/design/ui/stop-card";
import {
  BLUR_SMALL,
  EASE_IN_OUT,
  FAST,
  GLIDE,
  QUICK,
  SCALE_MEDIUM,
  SCALE_TINY,
  SMOOTH,
  fadeIn,
  orStill,
} from "./motion";
import { markTourSeen, tourSeen } from "./tour-store";

const ASK_LINE =
  "Type any question about your team or your league, such as start or sit, a trade, or the playoff race.";
const ASK_LINE_CLOSED =
  "Type any question about your team or your league, such as start or sit or the playoff race.";

export const STOPS = [
  {
    key: "suggestions",
    header: "Suggestions",
    line: "Picks for your team right now. Tap one to open it, or tap More for the full list.",
    selector: '[role="group"][aria-label="Suggestions"]',
  },
  {
    key: "ask",
    header: "Ask",
    line: ASK_LINE,
    selector: 'form[aria-label="Ask"]',
  },
  {
    key: "team",
    header: "Your team",
    line: "Tap to see the league as another manager.",
    selector: 'button[aria-label^="Your team:"]',
  },
  {
    key: "menu",
    header: "Menu",
    line: "Every page of the league lives here.",
    selector: 'button[aria-label="Open the menu"], nav[aria-label="Site menu"]',
  },
] as const;

export function stopsOf(tradesClosed: boolean): Stop[] {
  return STOPS.map((stop) =>
    stop.key === "ask" && tradesClosed ? { ...stop, line: ASK_LINE_CLOSED } : stop,
  );
}

type Stop = { key: string; header: string; line: string; selector: string };
type Target = Stop & { el: HTMLElement };
type Box = { x: number; y: number; width: number; height: number };
type Hole = Box & { radius: number };

export const START_DELAY_MS = 600;
const FIRST_START_DELAY_MS = Math.max(START_DELAY_MS, LOAD_BEAT_MS + 200);
const KEYBOARD_SETTLE_MS = 350;
const HOLE_PAD = 6;
const SMALL_PAD = 10;
const SMALL_BOX = 28;
const SCREEN_INSET = 8;
const CARD_GAP = 12;
const CARD_EDGE = 16;
const SCROLL_SETTLE_MS = 100;
const SCROLL_CAP_MS = 1000;

export function dismissStep(reason: StopCardDismissReason, last: boolean): "next" | "end" | null {
  if (reason === "outside-press") return last ? "end" : "next";
  if (reason === "escape-key" || reason === "back") return "end";
  return null;
}

function shown(el: HTMLElement): boolean {
  if (typeof el.checkVisibility === "function") return el.checkVisibility();
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    if (getComputedStyle(node).display === "none") return false;
  }
  return true;
}

function findTargets(stops: Stop[]): Target[] {
  return stops.flatMap((stop) => {
    const el = [...document.querySelectorAll<HTMLElement>(stop.selector)].find(shown);
    return el ? [{ ...stop, el }] : [];
  });
}

function painted(el: Element): boolean {
  const style = getComputedStyle(el);
  const fill = style.backgroundColor;
  const clear = fill === "transparent" || /rgba\(.*,\s*0\)$/.test(fill);
  return !clear || parseFloat(style.borderTopWidth) > 0 || style.boxShadow !== "none";
}

function visualRects(el: Element, depth = 0): DOMRect[] {
  if (painted(el) || (depth > 0 && el.matches("a, button, svg, img")))
    return [el.getBoundingClientRect()];
  const rects: DOMRect[] = [];
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      if (typeof range.getBoundingClientRect === "function")
        rects.push(range.getBoundingClientRect());
    } else if (node instanceof HTMLElement || node instanceof SVGElement) {
      if (getComputedStyle(node).display !== "none" && getComputedStyle(node).opacity !== "0")
        rects.push(...visualRects(node, depth + 1));
    }
  }
  return rects.filter((rect) => rect.width > 0 && rect.height > 0);
}

function visualBox(el: HTMLElement): Box {
  const own = el.getBoundingClientRect();
  const rects = visualRects(el);
  const all = rects.length > 0 ? rects : [own];
  const left = Math.max(SCREEN_INSET, Math.min(...all.map((r) => r.left)));
  const right = Math.min(window.innerWidth - SCREEN_INSET, Math.max(...all.map((r) => r.right)));
  const top = Math.min(...all.map((r) => r.top));
  const bottom = Math.max(...all.map((r) => r.bottom));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function measure(el: HTMLElement): Hole {
  const box = visualBox(el);
  const pad = box.height < SMALL_BOX ? SMALL_PAD : HOLE_PAD;
  const height = box.height + pad * 2;
  return { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height, radius: height / 2 };
}

const sameHole = (a: Hole | null, b: Hole) =>
  a !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

// WARNING: iOS 18 Safari lacks CSS anchor positioning, so this hook measures the hole by hand on each resize and scroll.
function useHole(el: HTMLElement | null): Hole | null {
  const [hole, setHole] = useState<Hole | null>(null);
  useLayoutEffect(() => {
    if (!el) return;
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = measure(el);
        setHole((old) => (sameHole(old, next) ? old : next));
      });
    };
    setHole(measure(el));
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(read) : null;
    observer?.observe(el);
    const viewport = window.visualViewport;
    window.addEventListener("resize", read);
    document.addEventListener("scroll", read, true);
    viewport?.addEventListener("resize", read);
    viewport?.addEventListener("scroll", read);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", read);
      document.removeEventListener("scroll", read, true);
      viewport?.removeEventListener("resize", read);
      viewport?.removeEventListener("scroll", read);
    };
  }, [el]);
  return hole;
}

function modalOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null;
}

function focusedField(): HTMLElement | null {
  const el = document.activeElement;
  return el instanceof HTMLElement &&
    el.matches("input, textarea, [contenteditable]:not([contenteditable='false'])")
    ? el
    : null;
}

const REPLAY_EVENT = "cpc:tour-replay";

export function replayTour() {
  window.dispatchEvent(new Event(REPLAY_EVENT));
}

export function Tour({ ready, tradesClosed = false }: { ready: boolean; tradesClosed?: boolean }) {
  const [phase, setPhase] = useState<"wait" | "replay" | "on" | "done">("wait");
  const mountedAt = useRef(0);
  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);
  useEffect(() => {
    if (!ready || (phase !== "wait" && phase !== "replay")) return;
    if (phase === "wait" && tourSeen()) {
      setPhase("done");
      return;
    }
    let timer: number | undefined;
    let blocked: boolean | undefined;
    const settle = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(start, KEYBOARD_SETTLE_MS);
    };
    const start = () => {
      const field = focusedField();
      if (!field) return setPhase("on");
      field.blur();
      window.visualViewport?.addEventListener("resize", settle);
      window.addEventListener("resize", settle);
      settle();
    };
    let delay =
      phase === "wait"
        ? Math.max(START_DELAY_MS, FIRST_START_DELAY_MS - (performance.now() - mountedAt.current))
        : START_DELAY_MS;
    const checkModal = () => {
      const now = modalOpen();
      if (now === blocked) return;
      blocked = now;
      window.clearTimeout(timer);
      if (!now) timer = window.setTimeout(start, delay);
      delay = START_DELAY_MS;
    };
    const observer = new MutationObserver(checkModal);
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-modal"],
    });
    checkModal();
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      window.visualViewport?.removeEventListener("resize", settle);
      window.removeEventListener("resize", settle);
    };
  }, [ready, phase]);
  useEffect(() => {
    if (!ready) return;
    const replay = () => setPhase((now) => (now === "on" ? now : "replay"));
    window.addEventListener(REPLAY_EVENT, replay);
    return () => window.removeEventListener(REPLAY_EVENT, replay);
  }, [ready]);
  return phase === "on" ? (
    <Stops stops={stopsOf(tradesClosed)} onEnd={() => setPhase("done")} />
  ) : null;
}

function scrollThen(el: HTMLElement, smooth: boolean, done: () => void): () => void {
  const rect = el.getBoundingClientRect();
  const inView =
    rect.top >= 0 &&
    rect.bottom <= window.innerHeight &&
    rect.left >= -1 &&
    rect.right <= window.innerWidth + 1;
  el.scrollIntoView?.({
    block: "nearest",
    inline: "nearest",
    behavior: smooth ? "smooth" : "instant",
  });
  if (inView) {
    done();
    return () => {};
  }
  // WARNING: WebKit fires no scrollend event, so the wait times the gap since the last scroll event.
  const start = performance.now();
  let moved = start;
  let frame = 0;
  const onScroll = () => (moved = performance.now());
  const stop = () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("scroll", onScroll, true);
  };
  const checkSettled = () => {
    const now = performance.now();
    if (now - moved < SCROLL_SETTLE_MS && now - start < SCROLL_CAP_MS)
      frame = requestAnimationFrame(checkSettled);
    else {
      stop();
      done();
    }
  };
  document.addEventListener("scroll", onScroll, true);
  frame = requestAnimationFrame(checkSettled);
  return stop;
}

const sideOf = (hole: Hole) =>
  hole.y + hole.height / 2 <= window.innerHeight / 2 ? "below" : "above";

function Swap({
  id,
  off,
  className = "",
  children,
}: {
  id: string | number;
  off: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={`grid ${className}`}>
      <AnimatePresence initial={false}>
        <SwapText key={id} off={off}>
          {children}
        </SwapText>
      </AnimatePresence>
    </span>
  );
}

function SwapText({ off, children }: { off: boolean; children: ReactNode }) {
  const present = useIsPresent();
  const blur = off ? undefined : { filter: BLUR_SMALL };
  const sharp = off ? undefined : { filter: "blur(0px)" };
  return (
    <motion.span
      aria-hidden={present ? undefined : true}
      className="[grid-area:1/1]"
      initial={{ opacity: 0, ...blur }}
      animate={{ opacity: 1, ...sharp }}
      exit={{ opacity: 0, ...blur }}
      transition={{ duration: QUICK, ease: EASE_IN_OUT }}
    >
      {children}
    </motion.span>
  );
}

function Stops({ stops, onEnd }: { stops: Stop[]; onEnd: () => void }) {
  const off = useMotionOff();
  const [targets] = useState(() => findTargets(stops));
  const [index, setIndex] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const [cardAt, setCardAt] = useState(0);
  const [open, setOpen] = useState(true);
  const target = at === null ? undefined : targets[at];
  const last = index === targets.length - 1;
  const hole = useHole(target?.el ?? null);
  const [side, setSide] = useState<"below" | "above" | null>(null);
  const [snap, setSnap] = useState(false);
  const held = useRef<{ x: number; y: number } | null>(null);
  const [gone, setGone] = useState(false);
  const holeLanded = useRef(true);
  const cardOut = useRef(false);

  useEffect(() => {
    markTourSeen();
  }, []);
  useEffect(() => {
    if (targets.length === 0) onEnd();
  }, [targets, onEnd]);
  useLayoutEffect(() => {
    const goal = targets[index];
    if (!goal) return;
    return scrollThen(goal.el, !off, () => setAt(index));
  }, [targets, index, off]);
  useLayoutEffect(() => {
    if (!target) return;
    target.el.setAttribute("data-tour-target", "");
    holeLanded.current = false;
    return () => target.el.removeAttribute("data-tour-target");
  }, [target]);

  useLayoutEffect(() => {
    holeLanded.current = false;
  }, [hole]);

  const wanted = hole ? sideOf(hole) : null;
  const flip =
    hole !== null && side !== null && at !== null && (wanted !== side || (off && cardAt !== at));
  useLayoutEffect(() => {
    if (flip) setGone(true);
  }, [flip]);
  const away = flip || gone;
  useLayoutEffect(() => {
    if (wanted === null || at === null) return;
    if (side === null) setSide(wanted);
    else if (!away && cardAt !== at) setCardAt(at);
  }, [wanted, side, away, cardAt, at]);
  useLayoutEffect(() => {
    if (!away) cardOut.current = false;
  }, [away]);
  useEffect(() => {
    if (!snap) return;
    const frame = requestAnimationFrame(() => setSnap(false));
    return () => cancelAnimationFrame(frame);
  }, [snap]);
  const land = () => {
    if (!away || !holeLanded.current || !cardOut.current || at === null) return;
    setSide(wanted);
    setCardAt(at);
    setSnap(true);
    setGone(false);
  };

  if (!target || !hole || side === null) return null;
  const cardStop = targets[cardAt];
  const next = () => (last ? setOpen(false) : setIndex(index + 1));
  const end = () => setOpen(false);
  const width = Math.min(320, window.innerWidth - CARD_EDGE * 2);
  const place = {
    x: Math.min(
      Math.max(CARD_EDGE, hole.x + hole.width / 2 - width / 2),
      window.innerWidth - CARD_EDGE - width,
    ),
    y: side === "below" ? hole.y + hole.height + CARD_GAP : hole.y - CARD_GAP,
  };
  const card = away && held.current ? held.current : place;
  held.current = card;
  const move = orStill(off || snap, GLIDE);
  // WARNING: framer-motion starts an x or y glide one frame before a width glide, so the hole and card move by left and top.
  const holeBox = {
    left: hole.x,
    top: hole.y,
    width: hole.width,
    height: hole.height,
    borderRadius: hole.radius,
  };
  const cardBox = { left: card.x, top: card.y };

  return (
    <>
      {createPortal(
        <motion.div
          aria-hidden
          data-tour-hole=""
          className="pointer-events-none fixed top-0 left-0 z-[60]"
          style={{ boxShadow: "0 0 0 200vmax var(--color-tour-scrim)" }}
          initial={{ opacity: 0, ...holeBox }}
          animate={{ opacity: open ? 1 : 0, ...holeBox }}
          transition={{ default: orStill(off, GLIDE), opacity: fadeIn(open ? FAST : QUICK) }}
          onAnimationComplete={() => {
            holeLanded.current = true;
            land();
          }}
        />,
        document.body,
      )}
      <StopCard
        open={open}
        onOpenChangeComplete={(isOpen) => !isOpen && onEnd()}
        onDismissAttempt={(details) => {
          const step = dismissStep(details.reason, last);
          if (step === "next") next();
          else if (step === "end") end();
        }}
      >
        <StopCardContent
          data-agent-hidden
          anchor={{ x: 0, y: 0 }}
          className="pointer-events-none !inset-0 h-dvh w-screen transition-opacity data-[ending-style]:opacity-0"
          style={{
            transitionDuration: `${QUICK}s`,
            transitionTimingFunction: `cubic-bezier(${SMOOTH.join(", ")})`,
          }}
        >
          <motion.div
            className="pointer-events-none fixed top-0 left-0"
            style={{ width, transformOrigin: "50% 0%" }}
            initial={{ ...cardBox, opacity: 0, scale: off ? 1 : SCALE_MEDIUM }}
            animate={{ ...cardBox, opacity: away ? 0 : 1, scale: open || off ? 1 : SCALE_TINY }}
            transition={{
              left: move,
              top: move,
              opacity: fadeIn(away ? QUICK : FAST),
              scale: { duration: open ? FAST : QUICK, ease: SMOOTH },
            }}
            onAnimationComplete={() => {
              if (!away) return;
              cardOut.current = true;
              land();
            }}
          >
            <div
              data-tour-card=""
              className="gap-sp-2 rounded-card border-door-hair bg-card p-sp-4 pt-sp-3 shadow-drop pointer-events-auto flex flex-col border"
              style={{ translate: side === "above" ? "0 -100%" : undefined }}
            >
              <div className="gap-sp-3 flex items-baseline justify-between">
                <StopCardTitle className="text-body text-ink m-0 leading-tight font-semibold">
                  <Swap id={cardStop.key} off={off}>
                    {cardStop.header}
                  </Swap>
                </StopCardTitle>
                <span className="text-meta tracking-caps text-mute flex-none font-mono leading-tight uppercase tabular-nums">
                  <Swap id={cardAt} off={off}>{`${cardAt + 1} of ${targets.length}`}</Swap>
                </span>
              </div>
              <div className="text-lead grid leading-snug text-pretty">
                {targets.map((stop) => (
                  <span
                    key={stop.key}
                    aria-hidden
                    data-line={stop.line}
                    className="invisible [grid-area:1/1] after:content-[attr(data-line)]"
                  />
                ))}
                <StopCardLine className="text-ink-2 m-0 [grid-area:1/1]">
                  <Swap id={cardStop.key} off={off}>
                    {cardStop.line}
                  </Swap>
                </StopCardLine>
              </div>
              <div className="mt-sp-1 gap-sp-2 flex items-center justify-between">
                <span aria-hidden className="gap-sp-1 flex items-center">
                  {targets.map((stop, dot) => (
                    <motion.span
                      key={stop.key}
                      data-tour-dot=""
                      data-current={dot === cardAt ? "" : undefined}
                      className="rounded-pill bg-ink h-1.5"
                      initial={false}
                      animate={{
                        width: dot === cardAt ? 18 : 6,
                        opacity: dot === cardAt ? 1 : 0.25,
                      }}
                      transition={orStill(off, { duration: FAST, ease: SMOOTH })}
                    />
                  ))}
                </span>
                <div className="gap-sp-1 flex items-center">
                  <Button
                    variant="plain"
                    type="button"
                    onClick={end}
                    className="press min-h-touch rounded-pill px-sp-3 text-body text-mute hover-fine:text-ink flex items-center font-semibold"
                  >
                    Skip
                  </Button>
                  <Button
                    variant="plain"
                    type="button"
                    onClick={next}
                    className="press min-h-touch rounded-pill bg-accent px-sp-5 text-body text-on-dark flex min-w-[5.5rem] items-center justify-center font-semibold"
                  >
                    {cardAt === targets.length - 1 ? "Done" : "Next"}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </StopCardContent>
      </StopCard>
    </>
  );
}
