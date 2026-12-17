"use client";

import { useEffect } from "react";
import type { ApiTarget } from "../lib/api";
import { getPassphrase } from "../lib/passphrase";
import { fetchAndStoreTeams } from "../lib/teams-store";

export function TeamsPrefetch({ target }: { target: ApiTarget }) {
  useEffect(() => {
    const passphrase = getPassphrase();
    if (!passphrase) return;
    fetchAndStoreTeams(target, passphrase).catch(() => {});
  }, [target]);
  return null;
}
