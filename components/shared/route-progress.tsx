"use client";

import { useI18n } from "@/components/i18n/locale-provider";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

/**
 * Barre de progression orange en haut de page : de 0 à 100 % pendant le
 * chargement initial puis à chaque navigation interne.
 */
function Bar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [progress, setProgress] = useState(0);
  const [instant, setInstant] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const start = () => {
    stop();
    setInstant(true);
    setProgress(0);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setInstant(false);
        setProgress(8);
      }),
    );
    timer.current = setInterval(() => {
      setProgress((value) => (value < 90 ? value + (90 - value) * 0.12 : value));
    }, 120);
  };

  const finish = () => {
    stop();
    setInstant(false);
    setProgress(100);
  };

  // Chargement initial : progression jusqu'à l'événement load.
  useEffect(() => {
    const begin = setTimeout(() => {
      start();
      if (document.readyState === "complete") {
        setTimeout(finish, 350);
      } else {
        window.addEventListener("load", finish, { once: true });
      }
    }, 0);
    return () => {
      clearTimeout(begin);
      window.removeEventListener("load", finish);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Navigation interne : démarre au clic sur un lien, termine au changement d'URL.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { t } = useI18n();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, search]);

  return (
    <div
      className="route-progress"
      role="progressbar"
      aria-label={t("route.loading")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
    >
      <div className="route-progress-bar" style={{ transform: `scaleX(${progress / 100})`, transition: instant ? "none" : undefined }} />
    </div>
  );
}

export function RouteProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
