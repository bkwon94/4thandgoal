"use client";

import { createContext, useContext, type ReactNode } from "react";

const SimLink = createContext<string | null>(null);

export function SimLinkProvider({ href, children }: { href: string | null; children: ReactNode }) {
  return <SimLink.Provider value={href}>{children}</SimLink.Provider>;
}

export const useSimLink = (): string | null => useContext(SimLink);
