declare global {
  interface Window {
    goatcounter?: {
      count?: (vars: { path: string; title?: string; event?: boolean }) => void;
    };
  }
}

export function usageScriptUrl(code: string | null): string | null {
  return code ? `https://${code}.goatcounter.com/count` : null;
}

export function countEvent(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.goatcounter?.count?.({ path: name, event: true });
  } catch {}
}
