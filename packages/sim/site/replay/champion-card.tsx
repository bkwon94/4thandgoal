import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import { thousands } from "@cpc/design/format/format";
import { PhotoFrame } from "@cpc/design/parts/photo-frame";
import { enter, type Pace } from "./pace";
import type { Champion } from "./season";
import { stableId } from "@cpc/design/lib/stable-id";

const RAYS =
  "repeating-conic-gradient(from 0deg, var(--color-accent) 0deg 4deg, transparent 4deg 18deg)";

export function ChampionCard({
  champion,
  avatar,
  runs,
  pace,
}: {
  champion: Champion;
  avatar: string | null;
  runs: number;
  pace: Pace;
}) {
  const burst = !pace.off && !pace.still;
  return (
    <motion.div
      role="group"
      aria-label="Champion of This Run"
      {...enter(pace, { scale: 0.96 }, { duration: 0.4 })}
      className="gap-sp-3 px-sp-4 relative flex flex-col items-center overflow-hidden text-center"
    >
      <div className="p-sp-6 relative flex items-center justify-center">
        {burst && (
          <>
            <motion.span
              aria-hidden="true"
              // oxlint-disable-next-line design/no-arbitrary-value -- the glow spills 40 percent past the card, a size relative to the card
              className="pointer-events-none absolute inset-[-40%] rounded-full"
              style={{ background: RAYS }}
              initial={{ opacity: 0, rotate: 0, scale: 0.6 }}
              animate={{ opacity: [0, 0.5, 0], rotate: 30, scale: 1.1 }}
              transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
            />
            <motion.span
              aria-hidden="true"
              className="border-accent pointer-events-none absolute inset-0 rounded-full border-2"
              initial={{ opacity: 1, scale: 0.6 }}
              animate={{ opacity: 0, scale: 1.8 }}
              transition={{ duration: 0.9, delay: 0.3, ease: "easeOut" }}
            />
          </>
        )}
        <motion.span
          data-avatar
          {...enter(pace, { scale: 0.4 }, { spring: true, delay: 0.1 })}
          className="relative"
        >
          <PhotoFrame src={avatar} name={champion.name} size="lg" decorative />
        </motion.span>
        <motion.span
          data-trophy
          aria-hidden="true"
          {...stableId("sim-trophy")}
          {...enter(pace, { y: -24 }, { spring: true, delay: 0.35 })}
          className="text-accent-text absolute top-0 left-1/2 -translate-x-1/2"
        >
          <Trophy className="size-sp-6" strokeWidth={2.5} />
        </motion.span>
      </div>
      <motion.div
        {...enter(pace, {}, { duration: 0.4, delay: 0.5 })}
        className="gap-sp-1 flex flex-col items-center"
      >
        <span className="text-meta tracking-caps text-accent-text font-mono font-bold uppercase">
          Champion of This Run
        </span>
        <span className="text-score text-on-dark leading-tight font-bold">{champion.name}</span>
        <span className="text-body text-on-dark-2">{`Wins the title in ${champion.title}% of all ${thousands(runs)} runs`}</span>
      </motion.div>
    </motion.div>
  );
}
