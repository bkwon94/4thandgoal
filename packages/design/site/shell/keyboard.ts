import { useEffect, useState, useSyncExternalStore } from "react";

let open = false;
let raised = false;
const listeners = new Set<() => void>();

const RAISED_MIN = 80;

function setOpen(next: boolean) {
  if (open === next) return;
  open = next;
  document.documentElement.toggleAttribute("data-keyboard", next);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setRaised(next: boolean) {
  if (raised === next) return;
  raised = next;
  listeners.forEach((listener) => listener());
}

export function useKeyboardRaised(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => raised,
    () => false,
  );
}

// WARNING: iOS Safari shrinks only the visual viewport under the keyboard, and Chrome shrinks the layout viewport, so the inset is 0 in Chrome.
export function useKeyboardField() {
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) return;
    setOpen(true);
    const root = document.documentElement;
    const view = window.visualViewport;
    const full = root.clientHeight;
    const place = () => {
      const inset = view ? Math.max(0, root.clientHeight - view.height - view.offsetTop) : 0;
      const shrink = Math.max(0, full - root.clientHeight);
      root.style.setProperty("--keyboard-inset", `${Math.round(inset)}px`);
      setRaised(inset >= RAISED_MIN || shrink >= RAISED_MIN);
    };
    place();
    // WARNING: The iOS keyboard resizes and scrolls the visual viewport, and Chrome fires only a window resize, so all three listeners stay.
    view?.addEventListener("resize", place);
    view?.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    return () => {
      view?.removeEventListener("resize", place);
      view?.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      root.style.removeProperty("--keyboard-inset");
      setRaised(false);
      setOpen(false);
    };
  }, [focused]);
  return { onFocus: () => setFocused(true), onBlur: () => setFocused(false) };
}
