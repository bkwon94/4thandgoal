"use client";

import "./home.css";
import { Button } from "@cpc/design/ui/button";
import { type CSSProperties, type ReactNode, useId } from "react";
import { initialsOf } from "@cpc/league/initials";
import { leagueWrappedLabel, yourWrappedLabel } from "../labels";

export type HomeTeam = { name: string; avatar: string | null };

const rise = (step: number) => ({ "data-rise": "", style: { "--i": step } as CSSProperties });

export function WrappedTile({
  ground,
  kicker,
  title,
  line,
  mark,
  onPress,
  step = 0,
}: {
  ground: "brand" | "raised";
  kicker?: ReactNode;
  title: string;
  line: string;
  mark?: string;
  onPress: () => void;
  step?: number;
}) {
  const id = useId();
  return (
    <Button
      variant="plain"
      className="wr-palette wr-tile"
      data-ground={ground}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-line`}
      onClick={onPress}
      {...rise(step)}
    >
      {kicker ? <span className="wr-tile-kicker">{kicker}</span> : null}
      <span id={`${id}-title`} className="wr-tile-title">
        {title}
      </span>
      <span className="wr-tile-foot">
        <span id={`${id}-line`} className="wr-tile-line">
          {line}
        </span>
        <span aria-hidden className="wr-tile-art" data-mark={mark}>
          <span className="wr-tile-play">
            <svg viewBox="0 0 16 16">
              <path d="M5 3.2v9.6a.6.6 0 0 0 .92.5l7.4-4.8a.6.6 0 0 0 0-1L5.92 2.7A.6.6 0 0 0 5 3.2Z" />
            </svg>
          </span>
        </span>
      </span>
    </Button>
  );
}

export function WrappedHome({
  season,
  leagueName,
  yourTeam,
  onYours,
  onLeague,
}: {
  season: number;
  leagueName: string;
  yourTeam: HomeTeam | null;
  onYours: () => void;
  onLeague: () => void;
}) {
  return (
    <section className="wr-palette wr-home" aria-labelledby="wr-home-title">
      <div aria-hidden="true" className="wr-home-art">
        <div data-hero-art="texture" className="wr-home-glow" />
      </div>
      <div className="wr-home-in">
        <header className="wr-home-head">
          <p className="wr-home-label" {...rise(0)}>
            {leagueName.trim()}
          </p>
          <h1 id="wr-home-title" className="wr-home-hero">
            <span className="wr-home-year-clip">
              <span className="wr-home-year" {...rise(1)}>
                {season}
              </span>
            </span>
            <span className="wr-home-word" {...rise(2)}>
              is in the books
            </span>
          </h1>
          <p className="wr-home-line" {...rise(3)}>
            Every win, every bad break, and every title, told card by card.
          </p>
        </header>
        <div className="wr-home-tiles">
          <WrappedTile
            ground="brand"
            step={4}
            mark={String(season)}
            kicker={
              yourTeam ? (
                <>
                  {yourTeam.avatar ? (
                    <img className="wr-tile-avatar" src={yourTeam.avatar} alt="" />
                  ) : (
                    <span className="wr-tile-avatar wr-tile-initials" data-initials aria-hidden>
                      {initialsOf(yourTeam.name)}
                    </span>
                  )}
                  {yourTeam.name}
                </>
              ) : (
                "Your team"
              )
            }
            title={yourWrappedLabel(season)}
            line={yourTeam ? "Your season, card by card." : "Pick your team, then play its season."}
            onPress={onYours}
          />
          <WrappedTile
            ground="raised"
            step={5}
            kicker="The league"
            title={leagueWrappedLabel(season, leagueName)}
            line="The title run, the awards, and every team."
            onPress={onLeague}
          />
        </div>
        <p className="wr-home-foot" {...rise(6)}>
          The weekly reports and the manager pages stay in the menu.
        </p>
      </div>
    </section>
  );
}
