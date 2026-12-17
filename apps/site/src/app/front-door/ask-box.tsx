"use client";

import { Button } from "@cpc/design/ui/button";
import { Field } from "@cpc/design/ui/field";
import { Input } from "@cpc/design/ui/input";
import { type CSSProperties, useState } from "react";
import { ArrowUpIcon } from "lucide-react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { useKeyboardField } from "@cpc/design/shell/keyboard";
import { closeKeyboard, keepFocus } from "./keyboard-tap";
import { haloOf } from "./motion";
import { Spinner } from "./steps";

export function AskBox({
  onAsk,
  pending = false,
}: {
  onAsk?: (question: string) => void;
  pending?: boolean;
}) {
  const off = useMotionOff();
  const [value, setValue] = useState("");
  const question = value.trim();
  const keyboard = useKeyboardField();
  return (
    <Field
      render={<form />}
      aria-label="Ask"
      className="door-glass door-lift min-h-ask gap-sp-2 rounded-pill border-door-hair py-sp-1 pr-sp-1 pl-sp-5 focus-within:border-door-focus flex w-full items-center border transition-[border-color] duration-150"
      onSubmit={(event) => {
        event.preventDefault();
        if (!question || !onAsk || pending) return;
        onAsk(question);
        setValue("");
        closeKeyboard();
      }}
    >
      {
        // WARNING: iOS Safari zooms the page when a focused input has a font size under 16px, so keep this field at 16px or more.
      }
      <Input
        variant="plain"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onFocus={keyboard.onFocus}
        onBlur={keyboard.onBlur}
        placeholder="Ask about your team or the league"
        aria-label="Ask a question"
        enterKeyHint="send"
        autoComplete="off"
        className="text-lead text-ink placeholder:text-mute min-w-0 flex-1 bg-transparent leading-tight outline-none focus-visible:outline-none"
      />
      <Button
        variant="plain"
        type="submit"
        aria-label="Send"
        aria-busy={pending || undefined}
        disabled={!question || pending}
        onMouseDown={keepFocus}
        style={{ "--halo": haloOf(value) } as CSSProperties}
        className="send-halo size-send bg-accent text-on-dark disabled:bg-raised disabled:text-mute flex flex-none items-center justify-center rounded-full"
      >
        {pending ? (
          off ? (
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
          ) : (
            <Spinner className="text-lead font-mono leading-none" />
          )
        ) : (
          <ArrowUpIcon aria-hidden className="size-sp-5" strokeWidth={2.25} />
        )}
      </Button>
    </Field>
  );
}
