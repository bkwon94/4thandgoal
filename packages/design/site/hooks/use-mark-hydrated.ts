import { useEffect } from "react";

export function useMarkHydrated() {
  useEffect(() => {
    document.documentElement.setAttribute("data-hydrated", "");
  }, []);
}
