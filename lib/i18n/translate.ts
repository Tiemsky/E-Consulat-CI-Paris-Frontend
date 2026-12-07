import { defaultLocale, dictionaries, type Locale, type MessageKey } from "@/lib/i18n/messages";

export const localeStorageKey = "econsulat:locale";

/** Langue enregistrée par le sélecteur de langue ; le français hors navigateur. */
export function storedLocale(): Locale {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(localeStorageKey) === "en" ? "en" : defaultLocale;
  } catch {
    return defaultLocale;
  }
}

/** Traduction hors composant React (erreurs levées par les clients d'API, par exemple). */
export function translate(key: MessageKey, values?: Record<string, string | number>): string {
  const template = dictionaries[storedLocale()][key] ?? dictionaries[defaultLocale][key] ?? key;
  return values ? template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`)) : template;
}

/** Étiquette BCP 47 pour `Intl` selon la langue enregistrée. */
export function intlTag(locale: Locale = storedLocale()): string {
  return locale === "en" ? "en-GB" : "fr-FR";
}
