/** Texte d'un schéma de formulaire dans la langue choisie (`label_en`, `title_en`…), repli sur le français. */
export function localized(item: object | null | undefined, base: string, locale: string): string | undefined {
  const record = (item ?? {}) as Record<string, unknown>;
  const text = (suffix: string) => (typeof record[`${base}_${suffix}`] === "string" && record[`${base}_${suffix}`] ? (record[`${base}_${suffix}`] as string) : undefined);
  return locale === "en" ? (text("en") ?? text("fr")) : (text("fr") ?? text("en"));
}
