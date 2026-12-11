// Totals from our own visit counter (functions/api/hit.js). Open /api/stats for the last 7 days, /api/stats?days=30 for 30.
// Only totals are kept, so there is nothing personal to show.
export async function onRequestGet({ request, env }) {
  const days = Math.min(90, Math.max(1, parseInt(new URL(request.url).searchParams.get("days"), 10) || 7));
  const out = { days, from: "", to: "", views: 0, visits: 0, phone_visits: 0, sources: {}, countries: {}, pages: {}, by_day: {} };
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin" });
  for (let i = days - 1; i >= 0; i--) {
    const day = fmt.format(new Date(Date.now() - i * 86400e3));
    if (!out.from) out.from = day; out.to = day;
    const d = env.WP ? await env.WP.get("hits:" + day, "json") : null;
    if (!d) { out.by_day[day] = { visits: 0, views: 0 }; continue; }
    out.views += d.v; out.visits += d.s; out.phone_visits += d.m;
    out.by_day[day] = { visits: d.s, views: d.v };
    for (const [k, n] of Object.entries(d.src || {})) out.sources[k] = (out.sources[k] || 0) + n;
    for (const [k, n] of Object.entries(d.c || {})) out.countries[k] = (out.countries[k] || 0) + n;
    for (const [k, n] of Object.entries(d.p || {})) out.pages[k] = (out.pages[k] || 0) + n;
  }
  const sort = (o, max) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, max));
  out.sources = sort(out.sources, 20); out.countries = sort(out.countries, 15); out.pages = sort(out.pages, 20);
  return new Response(JSON.stringify(out, null, 1), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
