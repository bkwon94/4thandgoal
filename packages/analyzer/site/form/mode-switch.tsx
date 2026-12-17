"use client";

import { useEffect, useState } from "react";
import {
  createSegmentedControlController,
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@cpc/design/ui/segmented-control";
import type { AnalyzerMode } from "../lib/mode";

const MODES: { value: AnalyzerMode; label: string }[] = [
  { value: "grade", label: "Grade a trade" },
  { value: "find", label: "Find a trade" },
];

export function ModeSwitch({
  value,
  from = value,
  onChange,
  disabled,
}: {
  value: AnalyzerMode;
  from?: AnalyzerMode;
  onChange: (mode: AnalyzerMode) => void;
  disabled: boolean;
}) {
  const [shown, setShown] = useState(from);
  const [controller] = useState(() => createSegmentedControlController<AnalyzerMode>());
  const [moved] = useState(from !== value);
  useEffect(() => {
    if (moved && shown === value && document.activeElement === document.body) controller.focus();
  }, [moved, shown, value, controller]);
  useEffect(() => {
    if (shown === value) return;
    // WARNING: The browser must paint the pill at from before the move, so two requestAnimationFrame calls are needed; one frame skips the transition.
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setShown(value));
    });
    return () => cancelAnimationFrame(id);
  }, [shown, value]);
  return (
    <SegmentedControl<AnalyzerMode>
      aria-label="Mode"
      tone="dark"
      value={shown}
      controller={controller}
      onValueChange={(next) => next !== null && onChange(next)}
      disabled={disabled}
    >
      <SegmentedControlIndicator />
      {MODES.map((mode) => (
        <SegmentedControlItem key={mode.value} value={mode.value}>
          {mode.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
