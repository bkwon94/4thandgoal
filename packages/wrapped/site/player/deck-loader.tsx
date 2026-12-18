"use client";

import "./deck.css";
import { useEffect, useState } from "react";
import type { Avatars } from "../cards/pictures";
import { type Wrapped, wrappedSchema } from "../schema/wrapped";
import { WrappedPlayer } from "./player";

export default function DeckLoader({
  src,
  deckKey,
  avatars,
  yourTeam,
  onClose,
  onDeck,
}: {
  src: string;
  deckKey: string;
  avatars: Avatars;
  yourTeam: number | null;
  onClose: () => void;
  onDeck: (deckKey: string) => void;
}) {
  const [wrapped, setWrapped] = useState<Wrapped | null>(null);

  useEffect(() => {
    let live = true;
    fetch(src)
      .then((response) => response.json())
      .then((data: unknown) => {
        if (live) setWrapped(wrappedSchema.parse(data));
      })
      .catch(() => {
        if (live) onClose();
      });
    return () => {
      live = false;
    };
  }, [src, onClose]);

  if (!wrapped) return null;
  return (
    <WrappedPlayer
      wrapped={wrapped}
      deckKey={deckKey}
      avatars={avatars}
      yourTeam={yourTeam}
      onClose={onClose}
      onDeck={onDeck}
    />
  );
}
