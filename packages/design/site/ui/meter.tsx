/**
 * Meter built on the ui-sdk Meter: the root with the meter role, the track, the fill, the label, and the value.
 * It is the one place the site imports the ui-sdk Meter. The root reads the value, the range, and its name to a screen reader.
 * Use it when: a bar shows one reading within a known range, such as the share of the points of a game.
 * Do not use it when: the bar is a picture of a number that the page writes next to it. Use `BarFill` with `aria-hidden`.
 */
"use client";

import * as React from "react";
import {
  Meter as SdkMeter,
  MeterIndicator as SdkMeterIndicator,
  MeterLabel as SdkMeterLabel,
  MeterTrack as SdkMeterTrack,
  MeterValue as SdkMeterValue,
} from "@ui-sdk/react/meter";

// Each part passes its props through, so aria-*, data-agent-*, render, and ref reach the ui-sdk part. A part sets its own look.
function Meter(props: React.ComponentProps<typeof SdkMeter>) {
  return <SdkMeter {...props} />;
}

function MeterTrack(props: React.ComponentProps<typeof SdkMeterTrack>) {
  return <SdkMeterTrack {...props} />;
}

function MeterIndicator(props: React.ComponentProps<typeof SdkMeterIndicator>) {
  return <SdkMeterIndicator {...props} />;
}

function MeterLabel(props: React.ComponentProps<typeof SdkMeterLabel>) {
  return <SdkMeterLabel {...props} />;
}

function MeterValue(props: React.ComponentProps<typeof SdkMeterValue>) {
  return <SdkMeterValue {...props} />;
}

export { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue };
