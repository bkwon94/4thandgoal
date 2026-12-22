import { type ComponentType, useLayoutEffect, useRef } from "react";
import type { Card, CardId, Team } from "../schema/wrapped";
import type { Look } from "../player/deck-state";
import { L1, L2, L3, L4, L5, L6, L7, L8, L9, L10, L11, L12, L13, L14 } from "./league";
import { M1, M2, M3, M4, M5, M6, M7, M8, M9, M10, M11, M12, M13, M14, M15 } from "./manager";
import { m } from "./parts";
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
  L14,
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
  M15,
};

const LABEL: Record<CardId, string> = {
  L1: "The season",
  L2: "Champion",
  L3: "Points",
  L4: "Bad breaks",
  L5: "Upset",
  L6: "Margins",
  L7: "Busiest",
  L8: "Waiver wire",
  L9: "The draft",
  L10: "Projections",
  L11: "Trade of the year",
  L12: "Last place",
  L13: "Titles",
  L14: "Luck",
  M1: "Your season",
  M2: "Peak and floor",
  M3: "Best game",
  M4: "Close games",
  M5: "Your luck",
  M6: "Bad break",
  M7: "Swing game",
  M8: "Best lineup",
  M9: "Your draft",
  M10: "Waiver wire",
  M11: "Trades",
  M12: "Ride or die",
  M13: "Your bracket",
  M14: "Your title",
  M15: "Median game",
};

const TEXT_AT: Record<Look["family"], number> = {
  number: 1200,
  list: 1300,
  path: 1600,
  player: 1500,
  versus: 1500,
  chart: 2300,
};

const FIT_STEPS = 7;
const SMALLEST_FIT = 0.6;

function overflows(node: HTMLElement): boolean {
  return node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1;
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

export function CardView({
  card,
  deck,
  look,
  scope,
  team,
  avatars,
  openDeck,
  yourTeam,
  season,
}: {
  card: Card;
  deck: readonly Card[];
  look: Look;
  scope: string;
  team: Team | null;
  avatars: Avatars;
  openDeck: (rosterId: number) => void;
  yourTeam: number | null;
  season: number;
}) {
  const Viz = VIZ[card.id] as ComponentType<VizProps<Card>>;
  const viz = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = viz.current;
    if (!node) return;
    const fit = () => fitToRoom(node);
    fit();
    void document.fonts?.ready.then(fit);
    const watch = new ResizeObserver(fit);
    watch.observe(node);
    return () => watch.disconnect();
  }, [card]);
  return (
    <div
      className="wr-card-in"
      data-id={card.id}
      data-family={look.family}
      data-ground={look.ground}
    >
      <p className="wr-scope">{scope}</p>
      <header className="wr-head" {...m("fade", 0)}>
        <p className="wr-label">{LABEL[card.id]}</p>
        <h3 className="wr-title">{card.title}</h3>
      </header>
      <div ref={viz} className="wr-viz">
        <Viz
          card={card}
          deck={deck}
          team={team}
          avatars={avatars}
          openDeck={openDeck}
          yourTeam={yourTeam}
          season={season}
        />
      </div>
      <p className="wr-text" {...m("fade", TEXT_AT[look.family])}>
        {card.text}
      </p>
    </div>
  );
}
