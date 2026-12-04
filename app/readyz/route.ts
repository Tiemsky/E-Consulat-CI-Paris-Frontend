// Readiness probe for the deploy smoke test: answers 200 only when this server can really reach the API.
// A missing API_INTERNAL_URL or an unreachable API makes the deploy stop before traffic is switched.
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" };

export async function GET() {
  const base = process.env.API_INTERNAL_URL?.replace(/\/$/, "");
  if (!base) return new Response("API_INTERNAL_URL is not set", { status: 503, headers: noStore });
  try {
    const response = await fetch(`${base}/services`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!response.ok) return new Response(`API answered ${response.status}`, { status: 503, headers: noStore });
    return new Response("ok", { headers: noStore });
  } catch {
    return new Response("API unreachable", { status: 503, headers: noStore });
  }
}
