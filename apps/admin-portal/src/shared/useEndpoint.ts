import { api } from "@founders/api-client";
import { useCallback, useEffect, useState } from "react";

type Result<T> = { path: string; data?: T; error?: Error };

export function useEndpoint<T>(path: string) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => {
    setResult(null);
    setVersion((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setResult({ path, data }); })
      .catch((error: Error) => { if (!controller.signal.aborted) setResult({ path, error }); });
    return () => controller.abort();
  }, [path, version]);

  const current = result?.path === path ? result : null;
  return { data: current?.data, error: current?.error, loading: !current, reload };
}
