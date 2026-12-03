"use client";

import { useEffect, useState } from "react";

/** Retarde la propagation d'une valeur (saisie de recherche) pour éviter une requête par frappe. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
