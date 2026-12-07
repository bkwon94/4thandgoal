/**
 * Field built on the ui-sdk Field. It is the one place the site imports the ui-sdk Field.
 * It ties a form control to its label and its error, and it wires the id, the label, and aria-describedby.
 * Use it when: a form holds a field, such as a passphrase or a question. `render={<form />}` makes the form the field.
 * Do not use it when: the control has no form. Name a lone control with `aria-label`.
 */
"use client";

import * as React from "react";
import {
  Field as SdkField,
  FieldError as SdkFieldError,
  FieldLabel as SdkFieldLabel,
} from "@ui-sdk/react/field";

function Field(props: React.ComponentProps<typeof SdkField>) {
  return <SdkField {...props} />;
}

function FieldLabel(props: React.ComponentProps<typeof SdkFieldLabel>) {
  return <SdkFieldLabel {...props} />;
}

function FieldError(props: React.ComponentProps<typeof SdkFieldError>) {
  return <SdkFieldError {...props} />;
}

export { Field, FieldError, FieldLabel };
