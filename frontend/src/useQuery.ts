import { useEffect, useMemo, useState } from 'react';

export type QueryResult<T> = {
  data: T | null;
  loading: boolean;
  error: string;
};

const waiting = { data: null, loading: true, error: '' };

export function useQuery<T, Args extends unknown[]>(
  load: ((...args: Args) => Promise<T>) | null,
  ...args: Args
): QueryResult<T> {
  const request = useMemo(() => ({ load, args }), [load, ...args]);
  const [completed, setCompleted] = useState<{ request: typeof request; result: QueryResult<T> }>();

  useEffect(() => {
    if (!request.load) return;
    let active = true;
    request.load(...request.args).then((data) => {
      if (active) setCompleted({ request, result: { data, loading: false, error: '' } });
    }).catch((error: Error) => {
      if (active) setCompleted({ request, result: { data: null, loading: false, error: error.message } });
    });
    return () => { active = false; };
  }, [request]);

  if (!load) return { ...waiting, loading: false };
  return completed?.request === request ? completed.result : waiting;
}
