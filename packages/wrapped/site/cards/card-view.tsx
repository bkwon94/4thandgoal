import { type CSSProperties, type ComponentType, Fragment, useLayoutEffect, useRef } from "react";
import type { Card, CardId, Team } from "../schema/wrapped";
import type { Look } from "../player/deck-state";
import { L1, L2, L3, L4, L5, L6, L7, L8, L9, L10, L11, L12, L13 } from "./league";
import { M1, M2, M3, M4, M5, M6, M7, M8, M9, M10, M11, M12, M13, M14 } from "./manager";
import { step } from "./parts";
import type { Avatars } from "./pictures";
import type { VizProps } from "./props";

const VIZ: { [Id in CardId]: ComponentType<VizProps<Extract<Card, { id: Id }>>> } = {
  L1,
  L2,
  L3,
  L4,
  L5,
  L6,
  L7,
  L8,
  L9,
  L10,
  L11,
  L12,
  L13,
  M1,
  M2,
  M3,
  M4,
  M5,
  M6,
  M7,
  M8,
  M9,
  M10,
  M11,
  M12,
  M13,
  M14,
};

const FIT_STEPS = 7;
const SMALLEST_FIT = 0.55;

function overflows(node: HTMLElement): boolean {
  const children = [...node.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );
  if (children.length === 0) return false;
  const top = Math.min(...children.map((child) => child.offsetTop));
  const bottom = Math.max(...children.map((child) => child.offsetTop + child.offsetHeight));
  return bottom - top > node.clientHeight + 1;
}

function fitToRoom(node: HTMLElement) {
  node.style.removeProperty("--fit");
  if (!overflows(node)) return;
  let [low, high] = [SMALLEST_FIT, 1];
  for (let step = 0; step < FIT_STEPS; step++) {
    const middle = (low + high) / 2;
    node.style.setProperty("--fit", String(middle));
    if (overflows(node)) high = middle;
    else low = middle;
  }
  node.style.setProperty("--fit", low.toFixed(3));
}

const THEME: Record<CardId, string> = {
  L1: "Season numbers",
  L2: "Champion",
  L3: "Points",
  L4: "Bad breaks",
  L5: "Upset of the year",
  L6: "Closest and biggest",
  L7: "Busiest managers",
  L8: "Waiver wire",
  L9: "The draft",
  L10: "Surprises and letdowns",
  L11: "Trades",
  L12: "The bottom",
  L13: "Awards",
  M1: "Your season",
  M2: "Best and worst week",
  M3: "Best performance",
  M4: "Close calls",
  M5: "Luck",
  M6: "Bad breaks",
  M7: "The swing game",
  M8: "What could have been",
  M9: "Your draft",
  M10: "Your moves",
  M11: "Your trades",
  M12: "Ride or die",
  M13: "Playoffs",
  M14: "Your title",
};

const STAGE_WIDTH = 0.86;
const STAGE_HEIGHT = 0.4;
const STAGE_MOST = 2.4;
const STAGE_MIDDLE = 0.45;
const BAND_BELOW = 16;

function stageTitle(card: HTMLElement, title: HTMLElement) {
  const [width, height] = [card.clientWidth, card.clientHeight];
  const own = {
    left: title.offsetLeft,
    top: title.offsetTop,
    width: title.offsetWidth,
    height: title.offsetHeight,
  };
  if (own.width === 0 || own.height === 0) return;
  const scale = Math.min(
    (width * STAGE_WIDTH) / own.width,
    (height * STAGE_HEIGHT) / own.height,
    STAGE_MOST,
  );
  title.style.setProperty("--tx", `${width / 2 - (own.left + own.width / 2)}px`);
  title.style.setProperty("--ty", `${height * STAGE_MIDDLE - (own.top + own.height / 2)}px`);
  title.style.setProperty("--s", scale.toFixed(3));
  card.style.setProperty("--band", `${own.top + own.height + BAND_BELOW}px`);
}

function Chars({ text }: { text: string }) {
  let count = 0;
  return (
    <span aria-hidden className="wr-chars">
      {text.split(" ").map((word, index) => (
        <Fragment key={index}>
          {index > 0 ? " " : null}
          <span className="wr-word">
            {[...word].map((char) => (
              <span key={count} className="wr-char" style={{ "--c": count++ } as CSSProperties}>
                {char}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

export function CardView({
  card,
  look,
  number,
  scope,
  team,
  avatars,
  openDeck,
  yourTeam,
}: {
  card: Card;
  look: Look;
  number: number;
  scope: string;
  team: Team | null;
  avatars: Avatars;
  openDeck: (rosterId: number) => void;
  yourTeam: number | null;
}) {
  const Viz = VIZ[card.id] as ComponentType<VizProps<Card>>;
  const frame = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const viz = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const [box, heading, node] = [frame.current, title.current, viz.current];
    if (!box || !heading || !node) return;
    const fit = () => {
      fitToRoom(node);
      stageTitle(box, heading);
    };
    fit();
    void document.fonts?.ready.then(fit);
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    watch.observe(heading);
    return () => watch.disconnect();
  }, [card]);
  return (
    <div ref={frame} className="wr-card-in" data-id={card.id} data-ground={look.ground}>
      <span className="wr-slab" aria-hidden />
      <header className="wr-kick">
        <span>{THEME[card.id]}</span>
        <span className="wr-kick-scope">{scope}</span>
      </header>
      <h3 ref={title} className="wr-title" aria-label={card.title}>
        <Chars text={card.title} />
      </h3>
      <div ref={viz} className="wr-viz">
        <Viz card={card} team={team} avatars={avatars} openDeck={openDeck} yourTeam={yourTeam} />
      </div>
      <p data-a="rise" style={step(12)} className="wr-text">
        {card.text}
      </p>
    </div>
  );
}
