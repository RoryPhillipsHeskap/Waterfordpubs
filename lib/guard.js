// Shared rules for everything the public can send to WaterfordPubs.ie.
// Nothing a visitor submits takes effect until they click the link we email them, and gigs are screened before they show.
//
// Settings in the Cloudflare Pages project:
//   MAILERLITE_API_KEY   (secret)   MailerLite API token
//   WP                   (KV)       storage: pending confirmations, visitor gigs, claims, counts
//   TURNSTILE_SITEKEY    (text)     Cloudflare Turnstile site key (the bot check). Optional until set.
//   TURNSTILE_SECRET     (secret)   Cloudflare Turnstile secret key. The bot check is enforced once this is set.

export const GROUP = {
  newsletter: "205411280905831962", // Waterford Pubs - Thursday newsletter
  alerts: "205411281527637588",     // Waterford Pubs - Gig alerts
  claims: "205421889117489005",     // Waterford Pubs - Claims pending
  check: "205783234611513221",      // Waterford Pubs - Gigs to check
  inbox: "205783235159918537",      // Waterford Pubs - Site inbox (one system record)
  confirm: "205783742725227949",    // Waterford Pubs - Confirm link sent (joining it sends the "One tap to confirm" email)
};
export const INBOX_EMAIL = "info@waterfordpubs.ie";
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DAY = 86400e3;

export const json = (body, status = 200) =>
  new Response(JSON.stringify(typeof body === "boolean" ? { ok: body } : body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export const clean = (s, max) => String(s ?? "").replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin" }).format(new Date());

export async function sha(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("wp:" + String(s).trim().toLowerCase()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const token = () => [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, "0")).join("");

async function asset(env, request, path) {
  try {
    const r = await env.ASSETS.fetch(new URL(path, request.url));
    return r.ok ? await r.json() : null;
  } catch (e) { return null; }
}
// data/moderation.json is edited by the site's scheduled check (and by hand if ever needed):
//   approve: ids of held gigs that may show; remove: ids of gigs to hide; handled: ids of problem reports already dealt with;
//   trusted: [{ h: fingerprint of a verified pub's email, pub }] whose gigs skip the check.
export async function moderation(env, request) {
  const m = (await asset(env, request, "/data/moderation.json")) || {};
  return { approve: new Set(m.approve || []), remove: new Set(m.remove || []), handled: new Set(m.handled || []), trusted: m.trusted || [] };
}

// ---------- bot check and rate limit ----------
export async function human(env, request, tsToken) {
  if (!env.TURNSTILE_SECRET) return true; // not switched on yet
  if (!tsToken || typeof tsToken !== "string" || tsToken.length > 2100) return false;
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: tsToken, remoteip: request.headers.get("CF-Connecting-IP") || "" });
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    return !!(await r.json()).success;
  } catch (e) { return false; }
}
export async function allowed(env, request, max = 8) {
  if (!env.WP) return true;
  const key = "rate:" + (request.headers.get("CF-Connecting-IP") || "unknown");
  const now = Date.now();
  const hits = ((await env.WP.get(key, "json")) || []).filter((t) => t > now - 3600e3);
  if (hits.length >= max) return false;
  hits.push(now);
  await env.WP.put(key, JSON.stringify(hits), { expirationTtl: 3600 });
  return true;
}
// Only our own pages may post to the forms.
export function sameSite(request) {
  const o = request.headers.get("Origin");
  if (!o) return true;
  try { return new URL(o).host === new URL(request.url).host; } catch (e) { return false; }
}

// ---------- MailerLite ----------
export async function ml(env, method, path, body) {
  if (!env.MAILERLITE_API_KEY) return null;
  try {
    const r = await fetch("https://connect.mailerlite.com/api/" + path, {
      method, headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: "Bearer " + env.MAILERLITE_API_KEY },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) return null;
    return r.status === 204 ? {} : await r.json().catch(() => ({}));
  } catch (e) { return null; }
}
export const subscriber = (env, email, groups, fields) => ml(env, "POST", "subscribers", { email, ...(groups && groups.length ? { groups } : {}), ...(fields ? { fields } : {}) });

// Park a request and email its one-time link. Nothing happens until the link is used.
// The email is a MailerLite automation that starts when someone joins the "Confirm link sent" group,
// so the sender is taken out of that group and put back in each time, which sends a fresh email.
export async function park(env, kind, email, what, payload) {
  if (!env.WP) return false;
  const t = token();
  await env.WP.put("pend:" + t, JSON.stringify({ kind, email, payload, at: new Date().toISOString() }), { expirationTtl: 7 * 86400 });
  const r = await subscriber(env, email, null, { wp_confirm_link: t, wp_confirm_what: what });
  const id = r && r.data && r.data.id;
  if (!id) return false;
  await ml(env, "DELETE", "subscribers/" + id + "/groups/" + GROUP.confirm);
  return !!(await ml(env, "POST", "subscribers/" + id + "/groups/" + GROUP.confirm));
}

// ---------- visitor gigs ----------
const BAD = /\b(f+u+c+k+\w*|sh+i+t+\w*|c+u+n+t+\w*|bitch\w*|wank\w*|bollocks|n[i1]gg\w*|fagg?ot\w*|retard\w*|rape\w*|porn\w*|sex\w*|escort\w*|viagra|casino|crypto\w*|bitcoin|forex|loan[s]?|whatsapp|telegram|onlyfans)\b/i;
const LURE = /\bfree\s+(pints?|drinks?|bar|beer|shots?|booze|alcohol)\b|\b(2|two)\s*for\s*(1|one)\b|\bhappy\s+hour\b/i; // drink promotions are restricted by law in Ireland
const OK_HOSTS = ["facebook.com", "fb.me", "fb.com", "instagram.com", "eventbrite.ie", "eventbrite.com", "eventbrite.co.uk", "ticketmaster.ie", "tickets.ie", "universe.com", "theatreroyal.ie", "garterlane.ie", "banklane.ie", "ticketsolve.com", "youtube.com", "youtu.be"];
const host = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\.|^m\./, ""); } catch (e) { return ""; } };
const hostOk = (h, list) => list.some((x) => h === x || h.endsWith("." + x));
export const gigKey = (g) => (g.t + "|" + g.v + "|" + g.s).toLowerCase().replace(/[^a-z0-9|]+/g, "");

// Returns { error } when the gig can't be accepted at all, otherwise { gig, flags }.
// No flags means it can show as soon as the sender confirms; any flag holds it for a check.
export function screenGig(raw, pubs, now = today()) {
  const g = raw || {};
  const date = clean(g.s, 10), title = clean(g.t, 90), venue = clean(g.v, 80);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date + "T12:00:00Z")) || date < now) return { error: "date" };
  if (title.length < 3 || !/[a-z]/i.test(title)) return { error: "title" };
  const time = clean(g.time, 10);
  const srcRaw = clean(g.src, 300);
  const src = /^https:\/\/[^\s"'<>]+$/i.test(srcRaw) && host(srcRaw) ? srcRaw : "";
  const pub = (pubs || []).find((p) => p.n === venue);
  const gig = { t: title, v: venue, s: date, time: /^\d{1,2}:\d{2}$|^\d{1,2}(:\d{2})?\s?(am|pm)$/i.test(time) ? time : "", c: "Live music", src };
  const flags = [];
  if (!pub) flags.push("venue is not one of the listed pubs");
  if ((Date.parse(date) - Date.parse(now)) / DAY > 120) flags.push("more than 4 months away");
  if (BAD.test(title)) flags.push("wording needs a look");
  if (LURE.test(title)) flags.push("mentions a drinks offer");
  if (/https?:|www\.|\.(com|ie|net|org|co\.uk)\b|@|\d[\d\s-]{6,}\d/i.test(title)) flags.push("title has a link, email or phone number");
  if (/(.)\1{5,}/.test(title) || (title.length > 12 && title === title.toUpperCase() && /[A-Z]{12,}/.test(title.replace(/\s/g, "")))) flags.push("title looks like spam");
  if (srcRaw && !src) flags.push("link is not a normal web address");
  if (src) {
    const own = pub ? [pub.src, pub.fb, pub.ig].map(host).filter(Boolean) : [];
    if (!hostOk(host(src), OK_HOSTS.concat(own))) flags.push("link goes to an unfamiliar website");
  }
  return { gig, flags };
}

export async function storedGigs(env) {
  const s = env.WP ? (await env.WP.get("user-events", "json")) || {} : {};
  return (s.events || []).filter((e) => (e.s || "") >= today());
}
// The gigs the public may see: confirmed and clean, or approved by the check, and not removed.
export async function publicGigs(env, request) {
  let all = [];
  try { all = await storedGigs(env); } catch (e) { return []; }
  if (!all.length) return [];
  const mod = await moderation(env, request);
  return all.filter((e) => (e.st !== "held" || mod.approve.has(e.id)) && !mod.remove.has(e.id))
    .map((e) => ({ t: e.t, v: e.v, s: e.s, time: e.time || "", c: e.c || "Live music", src: e.src || "", ...(e.id ? { id: e.id } : {}) }));
}

// ---------- counts and the site inbox ----------
export async function count(env, what, extra) {
  if (!env.WP) return;
  try {
    const st = (await env.WP.get("stats", "json")) || { days: {}, reports: [] };
    const d = today();
    st.days[d] = st.days[d] || {};
    st.days[d][what] = (st.days[d][what] || 0) + 1;
    for (const k of Object.keys(st.days).sort().slice(0, -35)) delete st.days[k];
    if (extra && extra.report) st.reports = (st.reports || []).concat(extra.report).slice(-20);
    await env.WP.put("stats", JSON.stringify(st));
    await mirror(env, st, extra && extra.request);
  } catch (e) { /* counting must never break a form */ }
}
// The scheduled check can't reach this site's storage, so a small summary is kept on one MailerLite record it can read.
async function mirror(env, st, request) {
  let handled = new Set();
  if (request) handled = (await moderation(env, request)).handled;
  const w = {};
  for (const k of Object.keys(st.days).sort().slice(-8)) w[k.slice(5)] = st.days[k];
  const r = (st.reports || []).filter((x) => !handled.has(x.id) && Date.parse(x.at) > Date.now() - 5 * DAY).slice(-3);
  let out = JSON.stringify({ w, r });
  while (out.length > 1000 && r.length) { r.shift(); out = JSON.stringify({ w, r }); }
  if (out.length > 1000) out = JSON.stringify({ w: {}, r: [] });
  await subscriber(env, INBOX_EMAIL, [GROUP.inbox], { wp_site_inbox: out });
}

// ---------- saved-pub lists ----------
export const pubNames = (list) => [...new Set((Array.isArray(list) ? list : []).map((p) => clean(p, 80)).filter(Boolean))];
// MailerLite text fields hold 1024 characters; keep whole pub names only.
export function followed(list) {
  let out = "";
  for (const p of pubNames(list).slice(0, 60)) {
    const next = out ? out + "; " + p : p;
    if (next.length > 1000) break;
    out = next;
  }
  return out;
}

