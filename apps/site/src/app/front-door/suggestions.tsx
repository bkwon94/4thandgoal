"use client";

import { Button } from "@cpc/design/ui/button";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { type ComponentProps, type ReactNode, useId, useRef, useState } from "react";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@cpc/design/ui/collapsible";
import { ChevronDownIcon } from "lucide-react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { closeKeyboard, keepFocus } from "./keyboard-tap";
import { FAST, GLIDE, QUICK, STAGGER, fadeIn, morphId, staggerOf } from "./motion";
import { openTopics, type Topic } from "./topics";

const CHIP_GLIDE = { type: "spring", bounce: 0, duration: 0.4 } as const;

function SuggestionChip({
  onClick,
  className,
  children,
  ...motionProps
}: Omit<ComponentProps<typeof motion.button>, "onClick" | "children"> & {
  onClick: () => void;
  children: ReactNode;
}) {
  const present = useIsPresent();
  return (
    <Button
      variant="plain"
      onClick={onClick}
      className={className}
      aria-hidden={present ? undefined : true}
      disabled={!present || undefined}
      render={<motion.button {...motionProps} />}
    >
      {children}
    </Button>
  );
}

export function Suggestions({
  picks,
  facts,
  moreOpen,
  onMore,
  onPick,
  askFirst,
  tradesClosed = false,
}: {
  picks: string[] | null;
  facts: Record<string, string>;
  moreOpen: boolean;
  onMore: (open: boolean) => void;
  onPick: (key: string) => void;
  askFirst?: (then: () => void) => boolean;
  tradesClosed?: boolean;
}) {
  const off = useMotionOff();
  const offered = openTopics(tradesClosed);
  const stripId = useId();
  const [shown, setShown] = useState<string | null>(null);
  const pick = (key: string) => {
    setShown(null);
    onPick(key);
    closeKeyboard();
  };
  const reveal = (key: string) => {
    setShown(key);
    if (moreOpen) onMore(false);
  };
  const tap = (key: string) => {
    if (shown === key) return pick(key);
    if (askFirst?.(() => reveal(key))) return;
    reveal(key);
  };
  const topics = (picks ?? [])
    .map((key) => offered.find((topic) => topic.key === key))
    .filter((topic): topic is Topic => !!topic);
  const strip = moreOpen ? undefined : topics.find((topic) => topic.key === shown);
  const kept = useRef(strip);
  if (strip) kept.current = strip;
  const stripShown = strip ?? kept.current;
  return (
    <Collapsible open={moreOpen} className="flex flex-col">
      <div
        role="group"
        aria-label="Suggestions"
        aria-busy={picks === null || undefined}
        className="-mx-gutter -my-sp-1 scroll-px-gutter gap-sp-2 px-gutter py-sp-1 flex snap-x [scrollbar-width:none] flex-nowrap overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden"
      >
        <CollapsibleTrigger
          onMouseDown={keepFocus}
          // WARNING: A ui-sdk trigger press moves the focus and closes the phone keyboard, so onClick prevents the default.
          onClick={(event) => {
            event.preventDefault();
            setShown(null);
            onMore(!moreOpen);
          }}
          className="press door-sheen min-h-touch gap-sp-1 rounded-pill border-door-hair bg-card px-sp-4 text-body text-ink hover-fine:bg-raised aria-expanded:border-ink aria-expanded:bg-raised flex flex-none snap-start items-center border leading-tight font-semibold transition-[background-color,border-color,transform] duration-150"
        >
          <span>More</span>
          <ChevronDownIcon
            aria-hidden
            className={`size-sp-4 text-mute flex-none transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${moreOpen ? "-scale-y-100" : ""}`}
            strokeWidth={2.25}
          />
        </CollapsibleTrigger>
        {picks === null && (
          <div aria-hidden className="contents">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                data-placeholder=""
                className="min-h-touch rounded-pill border-door-hair bg-card px-sp-4 flex w-28 min-w-0 flex-initial items-center border opacity-60"
              >
                <span className="h-sp-3 rounded-pill bg-raised w-full" />
              </div>
            ))}
          </div>
        )}
        <AnimatePresence initial={false} mode="popLayout">
          {topics.map((topic, index) => (
            <SuggestionChip
              key={topic.key}
              type="button"
              layout={!off}
              layoutId={off ? undefined : morphId(topic.key)}
              aria-label={`${topic.name}: ${facts[topic.key]}`}
              aria-expanded={strip?.key === topic.key}
              aria-controls={stripId}
              onMouseDown={keepFocus}
              onClick={() => tap(topic.key)}
              initial={off ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              animate={off ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={
                off
                  ? { opacity: 0, transition: fadeIn(QUICK) }
                  : { opacity: 0, scale: 0.97, transition: fadeIn(QUICK) }
              }
              transition={
                off
                  ? fadeIn(FAST, index * STAGGER)
                  : { ...CHIP_GLIDE, layout: GLIDE, opacity: fadeIn(FAST, index * STAGGER) }
              }
              className="press door-sheen min-h-touch rounded-pill border-door-hair bg-card px-sp-4 hover-fine:bg-raised aria-expanded:border-ink aria-expanded:bg-raised flex flex-none snap-start items-center border text-left transition-[background-color,border-color,transform] duration-150"
            >
              <span
                aria-hidden
                className="text-body text-ink leading-tight font-semibold whitespace-nowrap"
              >
                {topic.chip}
              </span>
            </SuggestionChip>
          ))}
        </AnimatePresence>
      </div>
      <Collapsible open={!!strip} render={<div id={stripId} />}>
        <CollapsiblePanel grow>
          {stripShown && (
            <div className="pt-sp-2">
              <Button
                variant="plain"
                aria-label={`Open ${stripShown.name}`}
                onMouseDown={keepFocus}
                onClick={() => pick(stripShown.key)}
                className="press door-sheen min-h-touch gap-sp-3 rounded-tile border-door-hair bg-card px-sp-4 py-sp-2 hover-fine:bg-raised relative flex w-full items-center border text-left transition-[background-color,border-color,transform] duration-150"
              >
                <span className="relative min-w-0 flex-1">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={stripShown.key}
                      initial={off ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
                      animate={off ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)" }}
                      exit={off ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
                      transition={{ duration: QUICK, ease: "easeInOut" }}
                      className="text-meta text-ink block leading-tight"
                    >
                      <span className="font-semibold">{stripShown.name}</span>{" "}
                      <span className="font-mono tabular-nums">{facts[stripShown.key]}</span>
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span
                  aria-hidden
                  className="text-meta text-ink flex-none leading-tight font-semibold"
                >
                  Open →
                </span>
              </Button>
            </div>
          )}
        </CollapsiblePanel>
      </Collapsible>
      <CollapsiblePanel className="door-lift mt-sp-2 rounded-card border-door-hair bg-card motion-safe:data-starting-style:-translate-y-sp-1 origin-top-left overflow-hidden border transition-[opacity,scale,translate,filter] data-ending-style:duration-150 motion-safe:data-ending-style:translate-y-0 motion-safe:data-ending-style:scale-99 motion-safe:data-ending-style:blur-[2px] motion-safe:data-starting-style:scale-96 motion-safe:data-starting-style:blur-[2px] motion-reduce:transition-none">
        <ul
          aria-label="All Topics"
          className="max-h-more p-sp-1 m-0 flex list-none flex-col overflow-y-auto overscroll-contain"
        >
          {offered.map((topic, index) => {
            const fact = facts[topic.key];
            const ready = fact !== undefined;
            return (
              <motion.li
                key={topic.key}
                initial={off ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={off ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={fadeIn(FAST, 0.04 + staggerOf(index))}
              >
                <Button
                  variant="plain"
                  type="button"
                  disabled={!ready}
                  aria-label={ready ? `${topic.name}: ${fact}` : `${topic.name}: opens soon`}
                  onMouseDown={keepFocus}
                  onClick={() => pick(topic.key)}
                  className="press min-h-touch gap-sp-0 rounded-tile px-sp-3 py-sp-2 hover-fine:enabled:bg-raised flex w-full flex-col items-start justify-center text-left transition-[background-color,border-color,transform] duration-150 disabled:cursor-default"
                >
                  <span
                    data-topic-name=""
                    className={`text-body leading-tight font-semibold ${ready ? "text-ink" : "text-mute"}`}
                  >
                    {topic.name}
                  </span>
                  <span className="text-meta text-mute max-w-full truncate font-mono leading-tight tabular-nums">
                    {ready ? fact : "Opens soon"}
                  </span>
                </Button>
              </motion.li>
            );
          })}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}
