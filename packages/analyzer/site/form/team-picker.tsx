"use client";

import { Button } from "@cpc/design/ui/button";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import type { Team } from "../lib/api";
import { Avatar } from "@cpc/league/avatar";
import { AVATAR_FALLBACK } from "@cpc/league/images";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { DURATION, EASE_OUT, INSTANT } from "@cpc/design/lib/motion";
import { cn } from "@cpc/design/lib/utils";
import { Radio, RadioGroup } from "@cpc/design/ui/radio";

type TeamPickerProps = {
  label: string;
  teams: Team[];
  value: number | null;
  disabledId: number | null;
  onChange: (rosterId: number) => void;
  locked?: boolean;
};

export function TeamPicker({
  label,
  teams,
  value,
  disabledId,
  onChange,
  locked = false,
}: TeamPickerProps) {
  const [open, setOpen] = useState(true);
  const off = useMotionOff();
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const legendId = useId();
  const focusAfterOpen = useRef(false);
  const collapsed = value !== null && !open;
  const shown = collapsed ? teams.filter((team) => team.roster_id === value) : teams;

  useEffect(() => {
    if (!open || !focusAfterOpen.current) return;
    focusAfterOpen.current = false;
    fieldset.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus();
  }, [open]);

  function pick(rosterId: number) {
    setOpen(false);
    onChange(rosterId);
  }

  function reopen() {
    focusAfterOpen.current = true;
    setOpen(true);
  }

  const rows = shown.map((team) => {
    const disabled = locked || team.roster_id === disabledId;
    return (
      <motion.div
        key={team.roster_id}
        initial={off ? false : { height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={off ? INSTANT : { duration: DURATION.collapse, ease: EASE_OUT }}
        className="overflow-hidden"
      >
        <div className="pb-sp-1">
          <div
            className={cn(
              "group min-h-touch rounded-card bg-card has-[[role=radio][data-checked]]:bg-card-band has-[[role=radio][data-checked]]:text-on-dark has-[[role=radio]:focus-visible]:outline-accent flex items-center has-[[role=radio]:focus-visible]:outline-2 has-[[role=radio]:focus-visible]:outline-offset-2",
              disabled && "opacity-40",
            )}
          >
            <Radio
              value={String(team.roster_id)}
              disabled={disabled}
              className={cn(
                "min-h-touch gap-sp-3 px-sp-3 py-sp-1 flex min-w-0 flex-1 cursor-pointer items-center text-left outline-none",
                disabled ? "cursor-not-allowed" : "press",
              )}
            >
              <Avatar
                src={team.avatar ?? AVATAR_FALLBACK}
                className="bg-page flex-none rounded-full object-cover"
              />
              <span className="flex min-w-0 flex-col">
                <b className="text-row leading-tight font-extrabold">{team.team}</b>
                <span className="text-meta text-mute group-has-[[role=radio][data-checked]]:text-on-dark-muted">
                  {team.manager}
                </span>
              </span>
            </Radio>
            {collapsed && (
              <Button
                variant="plain"
                type="button"
                onClick={reopen}
                disabled={locked}
                aria-label={`Change ${label.toLowerCase()}`}
                className="press min-h-touch rounded-card px-sp-4 text-meta text-on-dark flex-none cursor-pointer font-bold tracking-wide uppercase underline underline-offset-4 disabled:cursor-not-allowed"
              >
                Change
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    );
  });

  return (
    <fieldset ref={fieldset} className="m-0 min-w-0 border-0 p-0">
      <legend
        id={legendId}
        className="mb-sp-2 text-meta text-accent-ink p-0 font-bold tracking-wide uppercase"
      >
        {label}
      </legend>
      <RadioGroup
        aria-labelledby={legendId}
        name={label}
        value={value === null ? null : String(value)}
        onValueChange={(next) => next !== null && pick(Number(next))}
        className="flex flex-col"
      >
        {off ? rows : <AnimatePresence initial={false}>{rows}</AnimatePresence>}
      </RadioGroup>
    </fieldset>
  );
}
