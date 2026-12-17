"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { Blurb } from "@cpc/design/parts/blurb";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { DURATION, rise } from "@cpc/design/lib/motion";
import { cn } from "@cpc/design/lib/utils";
import type { TeamNames, WaiverPlayer } from "./types";
import { beatenLine, holderLine, STANCE, teamName, trendingLine, waiverMetaLine } from "./format";

function BidBox({
  name,
  value,
  hot,
  children,
}: {
  name: string;
  value: string;
  hot?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("rounded-card px-sp-3 py-sp-2 flex-1", hot ? "bg-accent" : "bg-chip-dark")}>
      <div className="text-label tracking-caps text-on-dark-muted leading-tight uppercase">
        {name}
      </div>
      <div className="text-stat leading-stat font-extrabold tabular-nums">{value}</div>
      <div className="mt-sp-0 text-meta text-on-dark-2 leading-tight">{children}</div>
    </div>
  );
}

export function PlayerSheet({
  player,
  teams,
  expertsMissing,
  viewerBudget,
}: {
  player: WaiverPlayer | null;
  teams: TeamNames;
  expertsMissing: boolean;
  viewerBudget: number | null;
}) {
  const off = useMotionOff();
  const facts = player?.facts ?? [];
  const research = player?.research ?? [];
  const drop = player?.drop ?? null;
  const trending = player ? trendingLine(player) : null;
  const price = player?.price ?? null;
  const last = price?.last_like ?? null;
  const outbid = price && viewerBudget !== null ? price.outbid[String(viewerBudget)] : undefined;
  const outbidOver = price && viewerBudget !== null ? Math.min(price.bid, viewerBudget) : null;
  return (
    <section
      aria-label="Player sheet"
      className="mt-sp-3 rounded-card border-rule-dark bg-card-band px-sp-4 py-sp-3 border"
    >
      <p aria-live="polite" className="sr-only">
        {player ? `Sheet: ${player.name}` : ""}
      </p>
      {player && (
        <motion.div key={player.player_id} data-reveal {...rise(off, { duration: DURATION.page })}>
          <h2 className="text-lead tracking-snug m-0 leading-tight font-extrabold">
            {player.name}
          </h2>
          <div className="mt-sp-0 text-meta text-on-dark-muted tabular-nums">
            {waiverMetaLine(player)}
          </div>
          {drop && (
            <>
              <div className="mt-sp-1 text-meta text-accent-text font-bold">{holderLine(drop)}</div>
              <div className="mt-sp-1 text-meta text-on-dark-2 tabular-nums">
                {beatenLine(drop)}
              </div>
            </>
          )}
          {trending && (
            <div className="mt-sp-1 text-meta text-on-dark-2 tabular-nums">{trending}</div>
          )}
          {facts.length > 0 && (
            <ul aria-label="Facts" className="mt-sp-2 space-y-sp-1 m-0 list-none p-0">
              {facts.map((fact) => (
                <li key={fact.id}>
                  <Blurb dark className="text-meta leading-body">
                    {fact.text}
                  </Blurb>
                </li>
              ))}
            </ul>
          )}
          {research.length > 0 && (
            <ul
              aria-label="Claims"
              className="mt-sp-3 space-y-sp-2 border-rule-dark pt-sp-2 m-0 list-none border-t p-0"
            >
              {research.map((claim) => (
                <li key={claim.url} className="text-meta leading-body">
                  <a
                    href={claim.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-on-dark decoration-mute underline underline-offset-2"
                  >
                    {claim.text}
                  </a>
                  <div className="text-label tracking-caps text-on-dark-muted uppercase">{`${claim.source} · ${STANCE[claim.stance]}`}</div>
                </li>
              ))}
            </ul>
          )}
          {price && (
            <div className="mt-sp-3 gap-sp-2 flex items-stretch">
              <BidBox name="Bid to win" value={`$${price.bid}`} hot>
                {price.fact.text}
              </BidBox>
              {last && (
                <BidBox name={`Last ${player.position} won`} value={`$${last.bid}`}>
                  {`${last.name}, week ${last.week}, ${teamName(teams, last.roster_id)}`}
                </BidBox>
              )}
              {outbid !== undefined && (
                <BidBox name="Can outbid you" value={String(outbid)}>
                  {`Managers over $${outbidOver}`}
                </BidBox>
              )}
            </div>
          )}
        </motion.div>
      )}
      {expertsMissing && (
        <p className="mt-sp-3 text-meta text-on-dark-muted m-0 italic">
          The experts are out this week.
        </p>
      )}
    </section>
  );
}
