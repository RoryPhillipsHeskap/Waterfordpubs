import { SITE, MOODS, NIGHTS, PAGES, slug, loadData } from "../lib/render.js";
export async function onRequestGet(context) {
  const { pubs } = await loadData(context);
  const urls = ["/", ...PAGES.map((n) => "/" + n), ...NIGHTS.map((n) => "/" + n), ...MOODS.map((m) => "/" + m.slug), ...pubs.filter((p) => !p.lite).map((p) => "/pub/" + slug(p.n)), "/privacy.html"];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => "  <url><loc>" + SITE + u + "</loc><changefreq>" + (u.startsWith("/pub/") || u === "/privacy.html" ? "weekly" : "daily") + "</changefreq></url>").join("\n") + "\n</urlset>\n";
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
