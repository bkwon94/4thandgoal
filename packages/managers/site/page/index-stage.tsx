"use client";

import { useEffect, useRef, useState } from "react";
import { Hero } from "@cpc/design/parts/hero";
import { Tile } from "@cpc/design/parts/tile";
import { useLiveName } from "@cpc/league/live-names";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { GradeDial } from "./grade-dial";
import type { IndexRow } from "./index-list";
import { RACE_WORDS } from "./race-group";

const SWAP_MS = 600;

type Layer = { row: IndexRow; key: number };

function StageHero({ row, teams }: { row: IndexRow; teams: number }) {
  const name = useLiveName(row.id, row.name);
  return (
    <Hero
      label={`Stage: ${name}`}
      level={2}
      eyebrow={row.group === null ? undefined : RACE_WORDS[row.group]}
      title={<span className="[overflow-wrap:anywhere]">{row.name}</span>}
      meta={row.facts}
      feature={
        row.grade ? (
          <GradeDial parts={row.grade.parts} teams={teams} size="small" tone="hero" />
        ) : undefined
      }
      stats={<Tile tone="hero" label="Grade" value={row.grade ? row.grade.letter : "—"} />}
      action={
        <a
          href={row.href}
          className="press min-h-touch rounded-pill bg-accent px-sp-6 text-body text-on-dark inline-flex items-center justify-center font-bold no-underline"
        >
          Manager page
          <span className="sr-only">{` of ${row.name}`}</span>
        </a>
      }
    />
  );
}

export function IndexStage({ row, teams }: { row: IndexRow; teams: number }) {
  const off = useMotionOff();
  const [layers, setLayers] = useState<Layer[]>([{ row, key: 0 }]);
  const next = useRef(0);

  useEffect(() => {
    if (layers[layers.length - 1].row.id === row.id) return;
    next.current += 1;
    const key = next.current;
    if (off) {
      setLayers([{ row, key }]);
      return;
    }
    setLayers((now) => [...now.slice(-2), { row, key }]);
    const timer = setTimeout(
      () => setLayers((now) => now.filter((layer) => layer.key >= key)),
      SWAP_MS + 50,
    );
    return () => clearTimeout(timer);
  }, [row.id, off]);

  return (
    <div className="grid">
      {layers.map((layer, i) => {
        const top = i === layers.length - 1;
        return (
          <div
            key={layer.key}
            className="ix-layer [grid-area:1/1]"
            data-in={top && layer.key > 0 && !off ? "" : undefined}
            data-under={top ? undefined : ""}
            aria-hidden={top ? undefined : true}
            inert={!top}
          >
            <StageHero row={layer.row} teams={teams} />
          </div>
        );
      })}
    </div>
  );
}
