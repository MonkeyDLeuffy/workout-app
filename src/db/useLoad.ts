import { useCallback, useEffect, useState } from 'react';

/** Run an async loader on mount (and when deps change); returns [data, reload]. */
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[] = []): [T | undefined, () => void] {
  const [data, setData] = useState<T>();
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader, deps);
  useEffect(() => {
    let alive = true;
    load().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [load, tick]);
  return [data, () => setTick((t) => t + 1)];
}
