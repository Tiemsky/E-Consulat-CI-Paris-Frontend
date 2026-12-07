"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { localeStorageKey } from "@/lib/i18n/translate";
import { defaultLocale, dictionaries, type Locale, type MessageKey } from "@/lib/i18n/messages";

const storageKey = localeStorageKey;
const changeEvent = "econsulat:locale-change";

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translate;
  formatDate: (value: string | null | undefined, options?: Intl.DateTimeFormatOptions) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

function subscribe(onChange: () => void): () => void {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readLocale(): Locale {
  try {
    return window.localStorage.getItem(storageKey) === "en" ? "en" : "fr";
  } catch {
    return defaultLocale;
  }
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribe, readLocale, () => defaultLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      /* stockage indisponible : la langue ne sera pas mémorisée */
    }
    window.dispatchEvent(new Event(changeEvent));
  }, []);

  const value = useMemo<LocaleContextValue>(() => {
    const dictionary = dictionaries[locale];
    const intlLocale = locale === "en" ? "en-GB" : "fr-FR";

    return {
      locale,
      setLocale,
      t: (key, values) => {
        const template = dictionary[key] ?? dictionaries[defaultLocale][key] ?? key;
        if (!values) return template;
        return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
      },
      formatDate: (input, options = { day: "numeric", month: "short", year: "numeric" }) => {
        if (!input) return "-";
        const date = new Date(input);
        return Number.isNaN(date.getTime()) ? "-" : new Intl.DateTimeFormat(intlLocale, options).format(date);
      },
    };
  }, [locale, setLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useI18n(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useI18n doit être utilisé dans LocaleProvider.");
  return context;
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div role="group" aria-label={t("common.language")} className={`inline-flex rounded-lg border border-[#e3e7df] bg-white p-0.5 text-xs font-bold ${className}`}>
      {(["fr", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={locale === code}
          onClick={() => setLocale(code)}
          className={`rounded-md px-2.5 py-1.5 uppercase transition ${locale === code ? "bg-[#143d2b] text-white" : "text-[#6a786e] hover:bg-[#f2f5ef]"}`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
