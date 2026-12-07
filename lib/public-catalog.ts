import "server-only";

export type PublicFamily = { slug: string; name: string; nameEn: string; kind: "operations" | "procedures"; count: number };

type ApiService = { slug: string; name_fr: string; name_en?: string; configurations?: Array<{ sub_service?: { slug: string } }> };

// Server-side calls cannot use the relative /api/v1 of the browser: API_INTERNAL_URL is an absolute address read at runtime.
const apiBaseUrl = (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002/api/v1").replace(/\/$/, "");

/**
 * Familles de démarches publiées par l'API (les mêmes que dans l'espace connecté). Retourne `null` quand l'API
 * ne répond pas, pour que la page d'accueil le dise au lieu d'afficher une liste inventée.
 */
export async function fetchPublicFamilies(): Promise<PublicFamily[] | null> {
  try {
    const response = await fetch(`${apiBaseUrl}/services`, { headers: { Accept: "application/json" }, next: { revalidate: 300 }, signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: ApiService[] };
    return (body.data ?? []).map((service) => {
      const configurations = service.configurations ?? [];
      const subServices = new Set(configurations.map((configuration) => configuration.sub_service?.slug)).size;
      // Même règle que le catalogue de l'espace connecté : une famille à un seul sous-service compte ses opérations.
      return subServices === 1
        ? { slug: service.slug, name: service.name_fr, nameEn: service.name_en || service.name_fr, kind: "operations" as const, count: configurations.length }
        : { slug: service.slug, name: service.name_fr, nameEn: service.name_en || service.name_fr, kind: "procedures" as const, count: subServices };
    });
  } catch {
    return null;
  }
}
