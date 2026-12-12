import { useCallback, useSyncExternalStore } from 'react';

// Things a visitor adds in demo mode are kept in this browser tab only (sessionStorage):
// another tab does not see them, and they are gone when the tab closes.
const listeners = new Set<() => void>();
const seen = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, empty: T): T {
  let raw: string | null = null;
  try { raw = sessionStorage.getItem(key); } catch { /* storage is blocked: nothing is kept */ }
  const hit = seen.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = empty;
  try { if (raw) value = JSON.parse(raw) as T; } catch { /* a damaged value: start again */ }
  seen.set(key, { raw, value });
  return value;
}

/** `empty` must be a constant defined outside the component. */
export function useTabList<T>(key: string, empty: T[]): [T[], (next: T[]) => boolean] {
  const subscribe = useCallback((notify: () => void) => { listeners.add(notify); return () => void listeners.delete(notify); }, []);
  const value = useSyncExternalStore(subscribe, () => read(key, empty), () => empty);
  const set = useCallback((next: T[]) => {
    try { sessionStorage.setItem(key, JSON.stringify(next)); } catch { return false; }
    listeners.forEach(notify => notify());
    return true;
  }, [key]);
  return [value, set];
}
