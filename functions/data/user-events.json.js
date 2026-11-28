// Serves the gigs people have added through the site (stored in KV by /api/submit).
export async function onRequestGet({ env }) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin" }).format(new Date());
  const stored = env.WP ? (await env.WP.get("user-events", "json")) || { events: [] } : { events: [] };
  const events = (stored.events || []).filter((e) => (e.s || "") >= today);
  return new Response(JSON.stringify({ events }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
  });
}
