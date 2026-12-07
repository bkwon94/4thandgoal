/**
 * Radio group built on the ui-sdk Radio. It is the one place the site imports the ui-sdk Radio.
 * The group holds one value, one tab stop, and the arrow keys between its radios. The indicator shows on the checked radio.
 * Use it when: the reader picks one item from a list, such as one team.
 * Do not use it when: the choice switches a view. Use `Tabs` or `SegmentedControl`.
 */
"use client";

import * as React from "react";
import {
  Radio as SdkRadio,
  RadioGroup as SdkRadioGroup,
  RadioIndicator as SdkRadioIndicator,
} from "@ui-sdk/react/radio";

// Each radio reports its state with aria-checked and data-checked, so the class of a part styles the checked state.
function RadioGroup<T extends string = string>(
  props: React.ComponentProps<typeof SdkRadioGroup<T>>,
) {
  return <SdkRadioGroup<T> {...props} />;
}

function Radio(props: React.ComponentProps<typeof SdkRadio>) {
  return <SdkRadio {...props} />;
}

function RadioIndicator(props: React.ComponentProps<typeof SdkRadioIndicator>) {
  return <SdkRadioIndicator {...props} />;
}

export { Radio, RadioGroup, RadioIndicator };
