/** Texte d'un schéma de formulaire dans la langue choisie (`label_en`, `title_en`…), repli sur le français. */
export function localized(item: object | null | undefined, base: string, locale: string): string | undefined {
  const record = (item ?? {}) as Record<string, unknown>;
  const text = (suffix: string) => (typeof record[`${base}_${suffix}`] === "string" && record[`${base}_${suffix}`] ? (record[`${base}_${suffix}`] as string) : undefined);
  return locale === "en" ? (text("en") ?? text("fr")) : (text("fr") ?? text("en"));
}

export type NamedItem = { name_fr?: string | null; name_en?: string | null; name?: string | null };

/**
 * Nom d'une catégorie, d'un sous-service ou d'une opération du catalogue dans la langue choisie.
 * L'API fournit `name_fr`, `name_en` (alias de `name`) ; repli sur l'autre langue si l'une manque.
 */
export function localizedName(item: NamedItem | null | undefined, locale: string): string | undefined {
  if (!item) return undefined;
  const pick = (...values: Array<string | null | undefined>): string | undefined => values.find((value): value is string => typeof value === "string" && value.trim() !== "");
  return locale === "en" ? pick(item.name_en, item.name, item.name_fr) : pick(item.name_fr, item.name_en, item.name);
}

/** Libellé d'une prestation : sous-service puis opération, ou le nom de la catégorie à défaut. */
export function configurationLabel(
  configuration: { service?: NamedItem | null; sub_service?: NamedItem | null; operation?: NamedItem | null },
  locale: string,
): string | undefined {
  const parts = [localizedName(configuration.sub_service, locale), localizedName(configuration.operation, locale)].filter(
    (part, index, all): part is string => Boolean(part) && all.indexOf(part) === index,
  );
  return parts.length > 0 ? parts.join(" · ") : localizedName(configuration.service, locale);
}
