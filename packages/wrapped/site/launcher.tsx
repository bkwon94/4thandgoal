"use client";

import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type { Avatars } from "./cards/pictures";

const DeckLoader = lazy(() => import("./player/deck-loader"));

const PARAM = "wrapped";

function deckInAddress(): string | null {
  return new URLSearchParams(window.location.search).get(PARAM);
}

function addressWith(deckKey: string | null): string {
  const params = new URLSearchParams(window.location.search);
  if (deckKey === null) params.delete(PARAM);
  else params.set(PARAM, deckKey);
  const search = params.toString();
  return `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;
}

export function openWrapped(deckKey: string): void {
  window.history.pushState(window.history.state, "", addressWith(deckKey));
  window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
}

export function WrappedLauncher({
  src,
  avatars,
  yourTeam,
}: {
  src: string;
  avatars: Avatars;
  yourTeam: () => number | null;
}) {
  const [deckKey, setDeckKey] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setDeckKey(deckInAddress());
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const close = useCallback(() => {
    window.history.replaceState(window.history.state, "", addressWith(null));
    setDeckKey(null);
  }, []);

  const openDeck = useCallback((next: string) => {
    window.history.pushState(window.history.state, "", addressWith(next));
    setDeckKey(next);
  }, []);

  if (deckKey === null) return null;
  return (
    <Suspense fallback={null}>
      <DeckLoader
        key={deckKey}
        src={src}
        deckKey={deckKey}
        avatars={avatars}
        yourTeam={yourTeam()}
        onClose={close}
        onDeck={openDeck}
      />
    </Suspense>
  );
}
