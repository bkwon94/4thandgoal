import { useEffect, useRef } from "react";

type Run = {
  controller: AbortController;
  isCurrent: () => boolean;
};

export function useRequest() {
  const runId = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const unmounted = useRef(false);

  useEffect(() => {
    // WARNING: React strict mode runs the cleanup and then the effect again on mount, so this reset keeps every run current.
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      controllerRef.current?.abort();
    };
  }, []);

  function start(): Run {
    const id = ++runId.current;
    const controller = new AbortController();
    controllerRef.current = controller;
    return { controller, isCurrent: () => id === runId.current && !unmounted.current };
  }

  function drop() {
    runId.current += 1;
  }

  return { start, drop };
}
