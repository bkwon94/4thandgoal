import { type ComponentType, useLayoutEffect, useRef } from "react";
import type { Card, CardId, Team } from "../schema/wrapped";
import type { Field } from "../player/deck-state";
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

export function CardView({
  card,
  field,
  number,
  scope,
  team,
  avatars,
  openDeck,
  yourTeam,
}: {
  card: Card;
  field: Field;
  number: number;
  scope: string;
  team: Team | null;
  avatars: Avatars;
  openDeck: (rosterId: number) => void;
  yourTeam: number | null;
}) {
  const Viz = VIZ[card.id] as ComponentType<VizProps<Card>>;
  const viz = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = viz.current;
    if (!node) return;
    const fit = () => fitToRoom(node);
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [card]);
  return (
    <div className="wr-card-in" data-id={card.id}>
      <span className="wr-number" aria-hidden>
        {String(number).padStart(2, "0")}
      </span>
      <header data-a="rise" style={step(0)} className="wr-kick">
        <span>{THEME[card.id]}</span>
        <span className="wr-kick-scope">{scope}</span>
      </header>
      <h3 data-a="rise" style={step(1)} className="wr-title">
        {card.title}
      </h3>
      <div ref={viz} className="wr-viz" data-field={field}>
        <Viz card={card} team={team} avatars={avatars} openDeck={openDeck} yourTeam={yourTeam} />
      </div>
      <p data-a="rise" style={step(2)} className="wr-text">
        {card.text}
      </p>
    </div>
  );
}
