import "server-only";

export type PublicFamily = { slug: string; name: string; procedures: number };

type ApiService = { slug: string; name_fr: string; configurations?: Array<{ sub_service?: { slug: string } }> };

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002/api/v1").replace(/\/$/, "");

/**
 * Familles de démarches publiées par l'API (les mêmes que dans l'espace connecté). Retourne `null` quand l'API
 * ne répond pas, pour que la page d'accueil le dise au lieu d'afficher une liste inventée.
 */
export async function fetchPublicFamilies(): Promise<PublicFamily[] | null> {
  try {
    const response = await fetch(`${apiBaseUrl}/services`, { headers: { Accept: "application/json" }, next: { revalidate: 300 }, signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: ApiService[] };
    return (body.data ?? []).map((service) => ({
      slug: service.slug,
      name: service.name_fr,
      procedures: new Set((service.configurations ?? []).map((configuration) => configuration.sub_service?.slug)).size,
    }));
  } catch {
    return null;
  }
}
