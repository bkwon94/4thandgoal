import type { MouseEvent } from "react";

export function keepFocus(event: MouseEvent) {
  event.preventDefault();
}

export function closeKeyboard() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
