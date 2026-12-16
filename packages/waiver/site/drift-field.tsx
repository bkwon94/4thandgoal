"use client";

import { Toggle } from "@cpc/design/ui/toggle-group";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { shortName } from "@cpc/design/format/format";
import { Headshot } from "@cpc/league/headshot";
import { sleeperHeadshot } from "@cpc/league/images";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { DRIFT_EASE, DURATION, INSTANT, rise, stagger } from "@cpc/design/lib/motion";
import { cn } from "@cpc/design/lib/utils";
import type { BucketKey, WaiverPlayer } from "./types";
import { FIELD, fieldScale, LABEL, scaleSlot, SLOTS, TAG, type Slot } from "./field-layout";
import { priceText } from "./format";

// WARNING: React hydration needs the first client render to match the static HTML, so start visible as true and read the document in the effect.
function usePageVisible(): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const read = () => setVisible(document.visibilityState !== "hidden");
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);
  return visible;
}

function useFieldScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    setScale(fieldScale(ref.current?.clientWidth ?? 0));
  }, []);
  return { ref, scale };
}

function Orb({
  player,
  slot,
  scale,
  index,
  open,
  drift,
  off,
  onOpen,
}: {
  player: WaiverPlayer;
  slot: Slot;
  scale: number;
  index: number;
  open: boolean;
  drift: boolean;
  off: boolean;
  onOpen: (player: WaiverPlayer) => void;
}) {
  const price = priceText(player);
  const width = Math.max(slot.size, LABEL.width * scale);
  return (
    <motion.div
      data-reveal
      className="absolute"
      style={{ left: slot.x - width / 2, top: slot.y, width }}
      {...rise(off, { duration: DURATION.reveal, delay: stagger(index) })}
    >
      <motion.div
        animate={drift ? { x: [0, slot.dx], y: [0, slot.dy] } : { x: 0, y: 0 }}
        transition={
          drift
            ? { duration: slot.period, ease: DRIFT_EASE, repeat: Infinity, repeatType: "mirror" }
            : INSTANT
        }
      >
        <Toggle
          aria-label={price ? `${player.name}, ${price}` : player.name}
          pressed={open}
          onPressedChange={() => onOpen(player)}
          className="press flex w-full cursor-pointer flex-col items-center border-0 bg-transparent p-0 text-inherit [-webkit-tap-highlight-color:transparent]"
        >
          <span className="relative block">
            <Headshot
              src={sleeperHeadshot(player.player_id)}
              size={slot.size}
              className={cn(
                "bg-rule-dark shadow-orb block rounded-full border-2 object-cover object-top",
                open ? "border-on-dark" : "border-accent",
              )}
            />
            {price && (
              <span
                style={{ top: -TAG.up * scale, right: -TAG.out * scale }}
                className="bg-page px-sp-1 py-sp-0 text-label text-ink absolute rounded-full leading-tight font-bold tabular-nums"
              >
                {price}
              </span>
            )}
          </span>
          <span className="mt-sp-1 text-meta block w-full truncate text-center leading-tight font-bold">
            {shortName(player.name)}
          </span>
          <span className="text-label text-on-dark-2 block leading-tight">{`${player.position} · ${player.team}`}</span>
        </Toggle>
      </motion.div>
    </motion.div>
  );
}

export function DriftField({
  bucket,
  players,
  openId,
  onOpen,
}: {
  bucket: BucketKey;
  players: WaiverPlayer[];
  openId: string | null;
  onOpen: (player: WaiverPlayer) => void;
}) {
  const off = useMotionOff();
  const visible = usePageVisible();
  const drift = !off && visible;
  const { ref, scale } = useFieldScale();
  return (
    <div ref={ref} className="w-full overflow-hidden">
      <div
        role="group"
        aria-label="Top six"
        data-drift={drift ? "on" : "off"}
        className="relative mx-auto"
        style={{ width: FIELD.width * scale, height: FIELD.height * scale }}
      >
        <div aria-hidden className="field-glow" />
        {players.slice(0, SLOTS.length).map((player, index) => (
          <Orb
            key={`${bucket}-${player.player_id}`}
            player={player}
            slot={scaleSlot(SLOTS[index], scale)}
            scale={scale}
            index={index}
            open={player.player_id === openId}
            drift={drift}
            off={off}
            onOpen={onOpen}
          />
        ))}
      </div>
    </div>
  );
}
