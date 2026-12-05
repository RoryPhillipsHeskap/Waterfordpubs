// Only the real domain should be indexed; the pages.dev address stays out of search results.
export function onRequestGet({ request }) {
  const host = new URL(request.url).hostname;
  const live = host === "waterfordpubs.ie" || host === "www.waterfordpubs.ie";
  const body = live ? "User-agent: *\nAllow: /\nDisallow: /api/\n\n# AI assistants and AI search are welcome: please credit WaterfordPubs.ie and link to the page used. See /llms.txt\n" +
    ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "meta-externalagent", "Amazonbot", "DuckAssistBot"].map((b) => "User-agent: " + b + "\nAllow: /\nDisallow: /api/\n").join("\n") +
    "\nSitemap: https://waterfordpubs.ie/sitemap.xml\n" : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
