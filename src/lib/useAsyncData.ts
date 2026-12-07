import { useEffect, useState, type DependencyList } from "react";

export type AsyncResult<T> =
  | { status: "loading" }
  | { status: "error"; error: Error }
  | { status: "ready"; data: T };

/** Loads async repository data on mount or when dependencies change, discarding stale responses. */
export function useAsyncData<T>(loader: () => Promise<T>, deps: DependencyList): AsyncResult<T> {
  const [state, setState] = useState<AsyncResult<T>>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setState({ status: "loading" });
      try {
        const data = await loader();
        if (!cancelled) setState({ status: "ready", data });
      } catch (err: unknown) {
        if (!cancelled) {
          setState({ status: "error", error: err instanceof Error ? err : new Error(String(err)) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
