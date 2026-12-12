import { appPath } from '../paths';
import { useEffect, useState } from 'react';

export type Loaded<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T };

// Fetches JSON in the browser after the page loads. Slot parts use it for data they bring themselves.
export function useJson<T>(url: string | null): Loaded<T> {
  const [result, setResult] = useState<Loaded<T>>({ state: 'loading' });
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setResult({ state: 'loading' });
    fetch(appPath(url), { signal: controller.signal })
      .then(response => (response.ok ? (response.json() as Promise<T>) : Promise.reject(new Error(String(response.status)))))
      .then(data => setResult({ state: 'ready', data }))
      .catch(error => { if ((error as Error).name !== 'AbortError') setResult({ state: 'error' }); });
    return () => controller.abort();
  }, [url]);
  return result;
}
