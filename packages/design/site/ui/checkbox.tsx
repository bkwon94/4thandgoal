/**
 * Checkbox built on the ui-sdk Checkbox. It is the one place the site imports the ui-sdk Checkbox.
 * The group holds one list of checked values. The indicator shows on a checked checkbox.
 * Use it when: the reader checks several items of a list, such as the players one side gets.
 * Do not use it when: the reader picks one item. Use `RadioGroup`.
 */
"use client";

import * as React from "react";
import {
  Checkbox as SdkCheckbox,
  CheckboxGroup as SdkCheckboxGroup,
  CheckboxIndicator as SdkCheckboxIndicator,
} from "@ui-sdk/react/checkbox";

// Each checkbox reports its state with aria-checked and data-checked, so the class of a part styles the checked state.
function CheckboxGroup<T extends string = string>(
  props: React.ComponentProps<typeof SdkCheckboxGroup<T>>,
) {
  return <SdkCheckboxGroup<T> {...props} />;
}

function Checkbox(props: React.ComponentProps<typeof SdkCheckbox>) {
  return <SdkCheckbox {...props} />;
}

function CheckboxIndicator(props: React.ComponentProps<typeof SdkCheckboxIndicator>) {
  return <SdkCheckboxIndicator {...props} />;
}

export { Checkbox, CheckboxGroup, CheckboxIndicator };
