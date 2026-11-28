// Only the real domain should be indexed; the pages.dev address stays out of search results.
export function onRequestGet({ request }) {
  const host = new URL(request.url).hostname;
  const live = host === "waterfordpubs.ie" || host === "www.waterfordpubs.ie";
  const body = live ? "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://waterfordpubs.ie/sitemap.xml\n" : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
