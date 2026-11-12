import { useState, useCallback, type Dispatch, type SetStateAction } from "react";

/**
 * A drop-in replacement for `useState` that persists the value to localStorage
 * under a namespaced key. Workflow record modules use this so that records
 * created/edited by users survive page reloads instead of resetting to the
 * INITIAL_* seed arrays.
 *
 * Mirrors the `useState` signature: returns `[value, setValue]` where
 * `setValue` accepts either a new value or an updater function.
 *
 * SSR-safe: on the server it behaves exactly like `useState` (no storage
 * access). On the client it reads the persisted value on first render and
 * writes on every change.
 */
export function usePersistedState<T>(
  key: string,
  initialValue: T,
): [T, Dispatch<SetStateAction<T>>] {
  const fullKey = `edunite2serve_ims_wf_${key}`;

  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const raw = window.localStorage.getItem(fullKey);
      if (raw == null) return initialValue;
      return JSON.parse(raw) as T;
    } catch {
      return initialValue;
    }
  });

  const set: Dispatch<SetStateAction<T>> = useCallback(
    (next: SetStateAction<T>) => {
      setValue((prev) => {
        const resolved =
          typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(fullKey, JSON.stringify(resolved));
          } catch {
            // ignore quota / serialisation errors — state still updates in memory
          }
        }
        return resolved;
      });
    },
    [fullKey],
  );

  return [value, set];
}
