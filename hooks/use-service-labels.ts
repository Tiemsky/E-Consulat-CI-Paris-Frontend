"use client";

import { useCallback, useEffect, useState } from "react";
import { authRequest } from "@/lib/auth-api";
import { useI18n } from "@/components/i18n/locale-provider";
import { configurationLabel } from "@/lib/localized";
import type { CatalogService } from "@/lib/types";

type Configuration = NonNullable<CatalogService["configurations"]>[number];

let cache: Map<string, Configuration> | null = null;
let pending: Promise<Map<string, Configuration>> | null = null;

function loadLabels(): Promise<Map<string, Configuration>> {
  if (cache) return Promise.resolve(cache);
  pending ??= authRequest<CatalogService[]>("/services", { method: "GET" })
    .then((response) => {
      const labels = new Map<string, Configuration>();
      for (const service of response.data ?? []) {
        for (const configuration of service.configurations ?? []) labels.set(configuration.key, configuration);
      }
      cache = labels;
      return labels;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** Libellé d'une configuration de service dans la langue choisie, chargé une seule fois pour toute l'application. */
export function useServiceLabels(): (key: string) => string {
  const { locale } = useI18n();
  const [labels, setLabels] = useState<Map<string, Configuration>>(cache ?? new Map());

  useEffect(() => {
    let active = true;
    void loadLabels().then((loaded) => active && setLabels(loaded)).catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return useCallback(
    (key: string) => {
      const configuration = labels.get(key);
      return (configuration && configurationLabel(configuration, locale)) ?? configuration?.slug ?? key;
    },
    [labels, locale],
  );
}
