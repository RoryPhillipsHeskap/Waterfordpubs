// Our own simple visit counter (added 11 Dec 2026). Cloudflare Web Analytics misses many phone visits, mostly
// people opening the site from inside the Facebook and Instagram apps, so the site counts its own page views too.
// Nothing personal is kept: no cookies, no IP addresses, no ids. Each day keeps only totals: page views, visits,
// phone or computer, where people came from, which pages, and which country (from Cloudflare's own lookup).
import { today } from "../../lib/guard.js";

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp\/|embedly|pingdom|uptime|monitor|python|curl|wget|httpclient|java\//i;

function source(ref, ua, utm) {
  const r = (ref || "").toLowerCase();
  if (utm) return utm.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "other";
  if (/instagram/i.test(ua) || r.includes("instagram.")) return "instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) || r.includes("facebook.") || r.includes("fb.")) return "facebook";
  if (r.includes("google.")) return "google";
  if (r.includes("bing.") || r.includes("duckduckgo.") || r.includes("yahoo.")) return "search_other";
  if (r.includes("chatgpt") || r.includes("openai") || r.includes("perplexity") || r.includes("claude.ai") || r.includes("copilot") || r.includes("gemini")) return "ai";
  if (r.includes("t.co") || r.includes("twitter.") || r.includes("x.com")) return "x";
  if (r.includes("tiktok")) return "tiktok";
  if (r.includes("waterfordpubs.ie")) return "internal";
  return r ? "other" : "direct";
}
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const trim = (o, max) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, max));

export async function onRequestPost({ request, env }) {
  const ok = new Response(null, { status: 204 });
  if (!env.WP) return ok;
  const ua = request.headers.get("User-Agent") || "";
  if (!ua || BOT.test(ua)) return ok;
  const origin = request.headers.get("Origin") || "";
  if (origin && !/^https:\/\/(www\.)?waterfordpubs\.ie$/.test(origin)) return ok;
  let b = {};
  try { b = JSON.parse((await request.text()).slice(0, 2000)); } catch (e) { return ok; }
  const path = String(b.p || "/").split("?")[0].replace(/[^a-z0-9\/\-]/gi, "").slice(0, 60) || "/";
  const key = "hits:" + today();
  try {
    const d = (await env.WP.get(key, "json")) || { v: 0, s: 0, m: 0, src: {}, p: {}, c: {} };
    d.v++; add(d.p, path); d.p = trim(d.p, 40);
    if (b.n) {
      d.s++;
      if (/Mobi|Android|iPhone|iPad/i.test(ua)) d.m++;
      add(d.src, source(b.r, ua, b.u)); add(d.c, (request.cf && request.cf.country) || "??"); d.c = trim(d.c, 15);
    }
    await env.WP.put(key, JSON.stringify(d), { expirationTtl: 120 * 86400 });
  } catch (e) { /* counting must never break the site */ }
  return ok;
}
