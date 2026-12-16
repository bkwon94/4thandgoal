/**
 * Meter built on the ui-sdk Meter: the root with the meter role, the track, and the fill.
 * It is the one place the site imports the ui-sdk Meter. The root reads the value, the range, and its name to a screen reader.
 * Use it when: a bar shows one reading within a known range, such as the share of the points of a game.
 * Do not use it when: the bar is a picture of a number that the page writes next to it. Use `BarFill` with `aria-hidden`.
 */
"use client";

import * as React from "react";
import {
  Meter as SdkMeter,
  MeterIndicator as SdkMeterIndicator,
  MeterTrack as SdkMeterTrack,
} from "@ui-sdk/react/meter";

function Meter(props: React.ComponentProps<typeof SdkMeter>) {
  return <SdkMeter {...props} />;
}

function MeterTrack(props: React.ComponentProps<typeof SdkMeterTrack>) {
  return <SdkMeterTrack {...props} />;
}

function MeterIndicator(props: React.ComponentProps<typeof SdkMeterIndicator>) {
  return <SdkMeterIndicator {...props} />;
}

export { Meter, MeterIndicator, MeterTrack };
