/**
 * The Open card: the one part that opens and closes a card in place, after the method of the Showcase Card item (ADR 0028).
 * The height grows on a spring, the details come into focus from a blur a beat behind it, and a chevron under the card turns.
 * Use it when: a card opens and closes in place.
 * Do not use it when: the card stays closed or open all the time. Use `Card`.
 */
"use client";

import { Button } from "../ui/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
  createCollapsibleController,
} from "../ui/collapsible";
import { ChevronDown } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { springCurve } from "../lib/spring";
import { cn } from "../lib/utils";
import { Card } from "./card";

const OPEN_CARD_DURATION = 0.45;

const SPRING = springCurve();

export type OpenCardAction = { href: string; label: string; hiddenLabel?: string };

type Marks = Record<`data-${string}`, string>;

type OpenCardProps = {
  panelId: string;
  head: ReactNode;
  headClassName?: string;
  overview?: ReactNode;
  chips?: readonly ReactNode[];
  text?: string | null;
  action?: OpenCardAction | null;
  children?: ReactNode;
  panelMarks?: Marks;
  textMarks?: Marks;
  as?: "li" | "div";
  look?: "card" | "row";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onEnter?: () => void;
};

export function OpenCard({
  panelId,
  head,
  headClassName,
  overview,
  chips = [],
  text,
  action,
  children,
  panelMarks,
  textMarks,
  as: Element = "li",
  look = "card",
  open: controlled,
  onOpenChange,
  onEnter,
}: OpenCardProps) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;

  const setOpen = (next: boolean) => {
    if (controlled === undefined) setOwn(next);
    onOpenChange?.(next);
  };

  // WARNING: The ui-sdk Collapsible with an open prop leaves the panel hidden=until-found after a find match, so a controller carries open.
  const [controller] = useState(createCollapsibleController);
  useEffect(() => {
    controller.setOpen(open);
  }, [controller, open]);

  const vars = {
    "--oc-dur": `${OPEN_CARD_DURATION}s`,
    "--oc-spring": SPRING,
  } as CSSProperties;
  const row = look === "row";

  const body = (
    <>
      <CollapsibleTrigger
        id={`${panelId}-head`}
        aria-controls={panelId}
        render={
          <Button
            variant="plain"
            className={cn(
              "press min-h-touch gap-sp-3 p-sp-4 flex w-full cursor-pointer flex-col border-0 bg-transparent pb-0 text-left text-inherit [-webkit-tap-highlight-color:transparent]",
              row && "p-0",
              headClassName,
            )}
          />
        }
      >
        {head}
      </CollapsibleTrigger>
      <div className="oc-body">
        <CollapsiblePanel
          id={panelId}
          hiddenUntilFound
          className="oc-inner transition-none data-ending-style:opacity-100 data-starting-style:opacity-100 motion-safe:data-ending-style:translate-y-0 motion-safe:data-starting-style:translate-y-0"
        >
          <div
            {...(open ? panelMarks : {})}
            className="oc-panel mx-sp-2 mt-sp-3 gap-sp-3 rounded-tile bg-raised p-sp-4 flex flex-col"
          >
            {overview && (
              <p className="text-lead text-ink m-0 leading-tight font-bold">{overview}</p>
            )}
            {chips.length > 0 && (
              <ul className="gap-sp-2 border-rule pb-sp-3 m-0 flex list-none flex-wrap border-b p-0">
                {chips.map((chip, index) => (
                  <li
                    key={index}
                    className="gap-sp-2 rounded-pill bg-card px-sp-3 py-sp-1 text-meta text-ink-2 inline-flex items-center font-mono leading-tight tabular-nums"
                  >
                    {chip}
                  </li>
                ))}
              </ul>
            )}
            {text && (
              <p className="max-w-measure text-lead leading-body text-ink-2 m-0" {...textMarks}>
                {text}
              </p>
            )}
            {children}
            {action && (
              <a
                href={action.href}
                className="press min-h-touch rounded-pill bg-ink px-sp-5 text-body text-page inline-flex w-fit items-center font-bold no-underline"
              >
                <span className="oc-roll" data-label={action.label}>
                  <span>{action.label}</span>
                </span>
                {action.hiddenLabel && <span className="sr-only">{action.hiddenLabel}</span>}
              </a>
            )}
          </div>
        </CollapsiblePanel>
      </div>
      {!row && (
        <CollapsibleTrigger
          id={`${panelId}-chevron`}
          aria-controls={panelId}
          aria-label={open ? "Hide the details" : "Show the details"}
          render={
            <Button
              variant="plain"
              className="press min-h-touch text-mute grid w-full cursor-pointer place-items-center border-0 bg-transparent p-0 [-webkit-tap-highlight-color:transparent]"
            />
          }
        >
          <ChevronDown aria-hidden="true" className="oc-chevron size-sp-5" strokeWidth={1.6} />
        </CollapsibleTrigger>
      )}
    </>
  );

  return (
    <Collapsible
      defaultOpen={open}
      controller={controller}
      onOpenChange={(next, details) => {
        if (details.reason !== "imperative") setOpen(next);
      }}
      render={
        <Element
          data-open={String(open)}
          className="open-card list-none"
          style={vars}
          onPointerEnter={onEnter}
          onFocus={onEnter}
        />
      }
    >
      {row ? (
        body
      ) : (
        <Card edge={open} className="overflow-hidden p-0">
          {body}
        </Card>
      )}
    </Collapsible>
  );
}
