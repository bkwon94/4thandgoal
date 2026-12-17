"use client";

import { Button } from "../ui/button";
import { MoonIcon, SunIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { DARK_CLASS, storeTheme } from "../lib/theme";
import { countEvent } from "../lib/usage";
import { cn } from "../lib/utils";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function rootIsDark() {
  return document.documentElement.classList.contains(DARK_CLASS);
}

function serverIsDark() {
  return true;
}

function switchTheme() {
  const dark = document.documentElement.classList.toggle(DARK_CLASS);
  storeTheme(dark ? "dark" : "light");
  countEvent(dark ? "theme-dark" : "theme-light");
  for (const listener of listeners) listener();
}

export function ThemeButton({ className }: { className: string }) {
  const dark = useSyncExternalStore(subscribe, rootIsDark, serverIsDark);
  const Icon = dark ? SunIcon : MoonIcon;
  return (
    <Button
      variant="plain"
      type="button"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={switchTheme}
      className={cn(
        "press size-touch text-ink hover-fine:text-accent-ink flex flex-none items-center justify-center",
        className,
      )}
    >
      <Icon aria-hidden className="size-sp-5" />
    </Button>
  );
}
