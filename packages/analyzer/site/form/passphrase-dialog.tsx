"use client";

import { useState, type FormEvent } from "react";
import { ErrorLine } from "@cpc/design/parts/error-line";
import { Button } from "@cpc/design/ui/button";
import { Field } from "@cpc/design/ui/field";
import { Input } from "@cpc/design/ui/input";
import { Label } from "@cpc/design/ui/label";
import { useKeyboardField } from "@cpc/design/shell/keyboard";
import { Sheet, SheetBackdrop, SheetContent, SheetTitle } from "@cpc/design/ui/sheet";

type PassphraseDialogProps = {
  open: boolean;
  error?: string;
  onSubmit: (passphrase: string) => void;
};

export function PassphraseDialog({ open, error, onSubmit }: PassphraseDialogProps) {
  const [value, setValue] = useState("");
  const keyboard = useKeyboardField();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    setValue("");
    onSubmit(trimmed);
  }

  return (
    <Sheet
      side="bottom"
      open={open}
      dismissible={false}
      container={typeof document === "undefined" ? undefined : document.body}
    >
      <SheetBackdrop />
      <SheetContent
        aria-describedby="passphrase-line"
        // oxlint-disable-next-line design/no-arbitrary-value -- the home bar of an iPhone needs the safe-area inset, which no token adds to a step
        className="max-w-sheet gap-sp-4 rounded-t-hero border-rule bg-card p-gutter shadow-sheet mx-auto flex w-full flex-col border border-b-0 pb-[calc(var(--spacing-gutter)+env(safe-area-inset-bottom))]"
      >
        <div className="gap-sp-2 flex flex-col">
          <SheetTitle className="text-stat leading-stat m-0 font-black uppercase">
            League Passphrase
          </SheetTitle>
          <p id="passphrase-line" className="text-lead text-mute m-0">
            Ask a league member for it.
          </p>
        </div>
        <Field render={<form onSubmit={handleSubmit} />} className="gap-sp-3 flex flex-col">
          {error && <ErrorLine>{error}</ErrorLine>}
          <Label
            htmlFor="passphrase"
            className="min-h-touch text-meta font-bold tracking-wide uppercase"
          >
            Passphrase
          </Label>
          <Input
            id="passphrase"
            type="password"
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={keyboard.onFocus}
            onBlur={keyboard.onBlur}
            className="h-touch rounded-card px-sp-3 text-lead"
          />
          <Button type="submit" className="press h-touch rounded-card text-lead font-bold">
            Continue
          </Button>
        </Field>
      </SheetContent>
    </Sheet>
  );
}
