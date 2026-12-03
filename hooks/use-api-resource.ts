"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthApiError, type ApiEnvelope } from "@/lib/auth-api";

type State<T> = {
  data: T | undefined;
  meta: ApiEnvelope<T>["meta"];
  loading: boolean;
  error: string;
};

/**
 * Charge une ressource authentifiée et la recharge quand `path` change.
 * `path = null` suspend la requête (ex. filtre pas encore prêt). Les réponses obsolètes
 * d'une navigation précédente sont ignorées pour éviter d'afficher des données périmées.
 */
export function useApiResource<T>(path: string | null) {
  const { user, authenticatedRequest } = useAuth();
  const [state, setState] = useState<State<T>>({ data: undefined, meta: undefined, loading: path !== null, error: "" });
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (path === null) return;
    const current = ++requestId.current;
    setState((previous) => ({ ...previous, loading: true, error: "" }));

    try {
      const response = await authenticatedRequest<T>(path, { method: "GET" });
      if (current !== requestId.current) return;
      setState({ data: response.data, meta: response.meta, loading: false, error: "" });
    } catch (caught) {
      if (current !== requestId.current) return;
      const message = caught instanceof AuthApiError || caught instanceof Error ? caught.message : "";
      setState((previous) => ({ ...previous, loading: false, error: message }));
    }
  }, [authenticatedRequest, path]);

  useEffect(() => {
    if (!user || path === null) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, path, user]);

  return { ...state, reload: load };
}
