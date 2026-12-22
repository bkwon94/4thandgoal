"use client";

import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { X } from "lucide-react";
import { Button } from "@cpc/design/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@cpc/design/ui/dialog";
import { CardView } from "../cards/card-view";
import type { Avatars } from "../cards/pictures";
import type { Wrapped } from "../schema/wrapped";
import { deckOf, deckReducer, looksOf, startDeck } from "./deck-state";
import { useReducedMotion } from "./reduced-motion";

const HOLD_MS = 200;
const SWIPE_CLOSE_PX = 140;
const SWIPE_CLOSE_SPEED = 0.5;
const WIPE_MS = 420;
const HINT_MS = 2400;

type Press = {
  id: number;
  x: number;
  y: number;
  held: boolean;
  drag: boolean;
  timer: ReturnType<typeof setTimeout>;
  trail: { y: number; t: number }[];
};

function useCardClock(run: number, ms: number, stopped: boolean, onEnd: () => void) {
  const left = useRef(ms);
  const lastRun = useRef(run);
  useEffect(() => {
    if (lastRun.current !== run) {
      lastRun.current = run;
      left.current = ms;
    }
    if (stopped) return;
    const started = performance.now();
    const timer = setTimeout(onEnd, left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(0, left.current - (performance.now() - started));
    };
  }, [run, ms, stopped, onEnd]);
}

export function WrappedPlayer({
  wrapped,
  deckKey,
  avatars,
  yourTeam,
  cardMs = wrapped.card_seconds * 1000,
  onClose,
  onDeck,
}: {
  wrapped: Wrapped;
  deckKey: string;
  avatars: Avatars;
  yourTeam: number | null;
  cardMs?: number;
  onClose: () => void;
  onDeck: (deckKey: string) => void;
}) {
  const deck = deckOf(wrapped, deckKey) ?? wrapped.league;
  const ids = useMemo(() => deck.cards.map((card) => card.id), [deck]);
  const looks = useMemo(() => looksOf(ids), [ids]);
  const [state, dispatch] = useReducer(deckReducer, deck.cards.length, startDeck);
  const [holds, setHolds] = useState<ReadonlySet<string>>(new Set());
  const [leaving, setLeaving] = useState<{ index: number; run: number } | null>(null);
  const [shownIndex, setShownIndex] = useState(state.index);
  if (shownIndex !== state.index) {
    setShownIndex(state.index);
    setLeaving({ index: shownIndex, run: state.run });
  }
  const press = useRef<Press | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const motionOff = useReducedMotion();
  const paused = holds.size > 0;
  const name = deck.team ? deck.team.team : wrapped.league_name;

  const hold = useCallback((reason: string, on: boolean) => {
    setHolds((before) => {
      if (before.has(reason) === on) return before;
      const next = new Set(before);
      if (on) next.add(reason);
      else next.delete(reason);
      return next;
    });
  }, []);

  const timeUp = useCallback(() => dispatch({ type: "timeUp" }), []);
  useCardClock(state.run, cardMs, paused || state.ended, timeUp);

  useEffect(() => {
    if (state.closed) onClose();
  }, [state.closed, onClose]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(null), WIPE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  useEffect(() => {
    const onVisibility = () => hold("hidden", document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [hold]);

  const [hint, setHint] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setHint(false), HINT_MS);
    return () => clearTimeout(timer);
  }, []);

  const openDeck = useCallback((rosterId: number) => onDeck(String(rosterId)), [onDeck]);

  function moveFrame(y: number | null) {
    const node = frame.current;
    if (!node) return;
    node.style.transform =
      y === null ? "" : `translateY(${y}px) scale(${1 - Math.max(0, y) / 2400})`;
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as Element).closest("button, a")) return;
    if (press.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const timer = setTimeout(() => {
      if (press.current && !press.current.drag) {
        press.current.held = true;
        hold("press", true);
      }
    }, HOLD_MS);
    press.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      held: false,
      drag: false,
      timer,
      trail: [],
    };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = press.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    current.trail = [...current.trail.slice(-5), { y: event.clientY, t: performance.now() }];
    if (!current.drag && dy > 10 && Math.abs(dy) > Math.abs(dx)) {
      current.drag = true;
      clearTimeout(current.timer);
      hold("drag", true);
    }
    if (current.drag) moveFrame(Math.max(0, dy));
  }

  function endPress(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const current = press.current;
    if (!current || current.id !== event.pointerId) return;
    clearTimeout(current.timer);
    press.current = null;
    if (current.drag) {
      hold("drag", false);
      const dy = event.clientY - current.y;
      const [first, last] = [current.trail[0], current.trail.at(-1)];
      const speed = first && last && last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
      if (!cancelled && (dy > SWIPE_CLOSE_PX || speed > SWIPE_CLOSE_SPEED)) {
        onClose();
        return;
      }
      moveFrame(null);
      return;
    }
    if (current.held) {
      hold("press", false);
      return;
    }
    if (cancelled) return;
    const box = event.currentTarget.getBoundingClientRect();
    dispatch({ type: event.clientX < box.left + box.width / 2 ? "back" : "next" });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      dispatch({ type: "next" });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      dispatch({ type: "back" });
    } else if (event.key === " " && !(event.target as Element).closest("button, a")) {
      event.preventDefault();
      hold("key", !holds.has("key"));
    }
  }

  const scope = `${name} · ${wrapped.season}`;
  const renderCard = (index: number, role: "current" | "leaving") => {
    const card = deck.cards[index];
    if (!card) return null;
    const current = role === "current";
    return (
      <section
        key={card.id}
        className="wr-card"
        data-ground={looks[index]!.ground}
        data-family={looks[index]!.family}
        data-role={role}
        data-direction={state.direction}
        data-opening={state.run === 0 ? "" : undefined}
        aria-hidden={current ? undefined : true}
        inert={current ? undefined : true}
        {...(current
          ? {
              role: "group",
              "aria-roledescription": "card",
              "aria-label": `Card ${index + 1} of ${deck.cards.length}`,
            }
          : {})}
      >
        <CardView
          card={card}
          deck={deck.cards}
          look={looks[index]!}
          scope={scope}
          team={deck.team}
          avatars={avatars}
          openDeck={openDeck}
          yourTeam={yourTeam}
          season={wrapped.season}
        />
      </section>
    );
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent
        initialFocus="content"
        className="wr-player"
        data-testid="wrapped-player"
        data-paused={paused}
        data-held={holds.has("press") || holds.has("drag")}
        data-motion={motionOff ? "reduced" : "full"}
        data-ground={looks[state.index]?.ground}
        style={{ "--card-ms": `${cardMs}ms` } as CSSProperties}
        onKeyDown={onKeyDown}
      >
        <DialogTitle className="sr-only">
          Wrapped: {name} {wrapped.season}
        </DialogTitle>
        <div className="wr-backdrop" aria-hidden />
        <div ref={frame} className="wr-frame">
          <div
            className="wr-stage"
            data-testid="wrapped-stage"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => endPress(event, false)}
            onPointerCancel={(event) => endPress(event, true)}
            onContextMenu={(event) => event.preventDefault()}
          >
            {leaving && leaving.index !== state.index ? renderCard(leaving.index, "leaving") : null}
            {renderCard(state.index, "current")}
          </div>
          {hint && state.index === 0 ? (
            <p className="wr-hint" aria-hidden>
              <span className="wr-hint-touch">Tap here for the next card</span>
              <span className="wr-hint-keys">Press → for the next card</span>
            </p>
          ) : null}
          <div className="wr-chrome">
            <ol className="wr-bars" aria-label="Cards">
              {deck.cards.map((card, index) => {
                const done = index < state.index || (index === state.index && state.ended);
                const now = index === state.index && !state.ended;
                return (
                  <li
                    key={card.id}
                    className="wr-bar"
                    aria-label={`Card ${index + 1}: ${done ? "done" : now ? "now" : "to come"}`}
                  >
                    <span
                      key={now ? state.run : "still"}
                      className="wr-fill"
                      data-state={done ? "done" : now ? "now" : "next"}
                    />
                  </li>
                );
              })}
            </ol>
            <DialogClose
              render={<Button variant="plain" className="wr-close" aria-label="Close" />}
            >
              <X aria-hidden className="wr-close-icon" />
            </DialogClose>
          </div>
        </div>
        <Button
          variant="plain"
          className="wr-nav wr-nav--back"
          aria-label="Back"
          onClick={() => dispatch({ type: "back" })}
        >
          <span aria-hidden>‹</span>
        </Button>
        <Button
          variant="plain"
          className="wr-nav wr-nav--next"
          aria-label="Next card"
          onClick={() => dispatch({ type: "next" })}
        >
          <span aria-hidden>›</span>
        </Button>
        <p className="sr-only" aria-live="polite">
          {deck.cards[state.index]?.title}
        </p>
      </DialogContent>
    </Dialog>
  );
}
