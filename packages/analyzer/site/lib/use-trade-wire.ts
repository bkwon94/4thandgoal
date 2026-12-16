"use client";

import { useEffect, useState } from "react";
import { type ApiTarget, fetchTradeWire, type WireTrade } from "./api";
import { getPassphrase } from "./passphrase";

export const POLL_MS = 10_000;

export type TradeWire = { trades: WireTrade[] | null; failed: boolean; readAt: number | null };

const UNREAD: TradeWire = { trades: null, failed: false, readAt: null };

export function useTradeWire(api: ApiTarget): TradeWire {
  const [wire, setWire] = useState<TradeWire>(UNREAD);
  const { url, client, season } = api;

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;

    const read = async () => {
      const passphrase = getPassphrase();
      if (passphrase === null) {
        setWire((last) => ({ ...last, failed: true }));
        return;
      }
      try {
        const trades = await fetchTradeWire({ url, client, season }, passphrase);
        if (!stopped) setWire({ trades, failed: false, readAt: Date.now() });
      } catch {
        if (!stopped) setWire((last) => ({ ...last, failed: true }));
      }
    };

    const start = () => {
      void read();
      timer = window.setInterval(read, POLL_MS);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") stop();
      else if (timer === undefined) start();
    };

    if (document.visibilityState !== "hidden") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [url, client, season]);

  return wire;
}
