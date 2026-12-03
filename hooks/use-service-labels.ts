"use client";

import { useCallback, useEffect, useState } from "react";
import { authRequest } from "@/lib/auth-api";
import type { CatalogService } from "@/lib/types";

let cache: Map<string, string> | null = null;
let pending: Promise<Map<string, string>> | null = null;

function loadLabels(): Promise<Map<string, string>> {
  if (cache) return Promise.resolve(cache);
  pending ??= authRequest<CatalogService[]>("/services", { method: "GET" })
    .then((response) => {
      const labels = new Map<string, string>();
      for (const service of response.data ?? []) {
        for (const configuration of service.configurations ?? []) {
          const item = configuration.operation ?? configuration.sub_service ?? configuration.service;
          labels.set(configuration.key, item?.name_fr ?? item?.name ?? configuration.slug);
        }
      }
      cache = labels;
      return labels;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** Libellé lisible d'une configuration de service, chargé une seule fois pour toute l'application. */
export function useServiceLabels(): (key: string) => string {
  const [labels, setLabels] = useState<Map<string, string>>(cache ?? new Map());

  useEffect(() => {
    let active = true;
    void loadLabels().then((loaded) => active && setLabels(loaded)).catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return useCallback((key: string) => labels.get(key) ?? key, [labels]);
}
