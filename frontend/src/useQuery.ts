
import { useEffect, useMemo, useState } from 'react';
import { ApiError, apiMessage } from './http';

export type QueryResult<T> = {
  data: T | null;
  loading: boolean;
  error: string;
  notFound: boolean;
  reload: () => void;
};

const waiting = { data: null, loading: true, error: '', notFound: false };

export function useQuery<T, Args extends unknown[]>(
  load: ((...args: Args) => Promise<T>) | null,
  ...args: Args
): QueryResult<T> {
  const [revision, setRevision] = useState(0);
  const request = useMemo(() => ({ load, args }), [load, revision, ...args]);
  const [completed, setCompleted] = useState<{
    request: typeof request;
    result: Omit<QueryResult<T>, 'reload'>;
  }>();

  useEffect(() => {
    if (!request.load) return;
    let active = true;
    request.load(...request.args).then((data) => {
      if (active) setCompleted({ request, result: { data, loading: false, error: '', notFound: false } });
    }).catch((error: unknown) => {
      if (!active) return;
      const notFound = error instanceof ApiError && error.status === 404 && !error.missingRoute;
      setCompleted({ request, result: { data: null, loading: false, error: apiMessage(error), notFound } });
    });
    return () => { active = false; };
  }, [request]);

  const reload = () => setRevision((current) => current + 1);
  if (!load) return { ...waiting, loading: false, reload };
  return { ...(completed?.request === request ? completed.result : waiting), reload };
}
