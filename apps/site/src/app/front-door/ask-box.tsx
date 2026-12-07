/**
 * The ask box of the front door: one field and a send button. The send button wakes in the accent once the field holds
 * a question, and its halo grows as the field fills, so the control says it is ready before the thumb reaches it. While
 * a question routes, the button holds busy with the braille spinner of the steps.
 */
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

/* `pending` is true while a question routes. The field still takes keys, and Send waits until the route answers. */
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
  // The field opens the keyboard on a phone, so the dock of the shell tucks away while it has the focus.
  const keyboard = useKeyboardField();
  return (
    // The form is the Field, so the Field ties the one field to it.
    <Field
      render={<form />}
      aria-label="Ask"
      className="door-glass door-lift min-h-ask gap-sp-2 rounded-pill border-door-hair py-sp-1 pr-sp-1 pl-sp-5 focus-within:border-door-focus flex w-full items-center border transition-[border-color] duration-150"
      onSubmit={(event) => {
        event.preventDefault();
        if (!question || !onAsk || pending) return;
        onAsk(question);
        setValue("");
        // The question went, so the keyboard closes and the Answer shows. The blur comes after the submit, so the press
        // of Send still keeps the focus until the click has sent.
        closeKeyboard();
      }}
    >
      {/* 16px or more, so iOS does not zoom the page when the field takes the focus. */}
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
        // The press keeps the focus in the field. A blur would close the keyboard and bring the dock back, the foot of
        // the Thread would drop under the thumb, and the click would land on the page, so the first tap would send nothing.
        onMouseDown={keepFocus}
        style={{ "--halo": haloOf(value) } as CSSProperties}
        className="send-halo size-send bg-accent text-on-dark disabled:bg-raised disabled:text-mute flex flex-none items-center justify-center rounded-full"
      >
        {pending ? (
          // Under reduced motion the busy button holds a static dot, as the live step does.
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
