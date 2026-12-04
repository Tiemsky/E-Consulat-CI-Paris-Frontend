// Liveness probe for the container health check and the deploy smoke test. It does not call the API on purpose:
// the web server relays /api to the API, so this route lives outside /api.
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("ok", { headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
}
