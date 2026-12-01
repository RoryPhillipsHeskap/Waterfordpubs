// WaterfordPubs.ie form handler (Cloudflare Pages Function).
// Newsletter sign-ups and gig alerts go to MailerLite. Gigs and pub claims are kept in KV.
//
// Settings needed in the Cloudflare Pages project:
//   MAILERLITE_API_KEY  (secret)  MailerLite API token
//   WP                  (KV namespace binding)  storage for gigs, claims and the rate limit

const GROUP_NEWSLETTER = "205411280905831962"; // Waterford Pubs - Thursday newsletter
const GROUP_ALERTS = "205411281527637588";     // Waterford Pubs - Gig alerts
const GROUP_CLAIMS = "205421889117489005";     // Waterford Pubs - Claims pending (nothing changes until the owner approves)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (ok, status = 200) =>
  new Response(JSON.stringify({ ok }), { status, headers: { "Content-Type": "application/json" } });

const clean = (s, max) => String(s ?? "").replace(/<[^>]*>/g, "").trim().slice(0, max);

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin" }).format(new Date());

async function allowed(env, ip) {
  if (!env.WP) return true;
  const key = "rate:" + ip;
  const now = Date.now();
  const hits = ((await env.WP.get(key, "json")) || []).filter((t) => t > now - 3600e3);
  if (hits.length >= 5) return false;
  hits.push(now);
  await env.WP.put(key, JSON.stringify(hits), { expirationTtl: 3600 });
  return true;
}

async function mailerlite(env, email, groups, fields) {
  if (!env.MAILERLITE_API_KEY) return false;
  const body = { email, groups };
  if (fields) body.fields = fields;
  const r = await fetch("https://connect.mailerlite.com/api/subscribers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: "Bearer " + env.MAILERLITE_API_KEY,
    },
    body: JSON.stringify(body),
  });
  return r.ok;
}

export async function onRequestPost({ request, env }) {
  let data;
  try {
    data = await request.json();
  } catch (e) {
    return json(false, 400);
  }
  if (!data || typeof data !== "object") return json(false, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await allowed(env, ip))) return json(false, 429);

  if (data.type === "newsletter") {
    const email = clean(data.email, 200);
    if (!EMAIL_RE.test(email)) return json(false, 400);
    return (await mailerlite(env, email, [GROUP_NEWSLETTER])) ? json(true) : json(false, 502);
  }

  if (data.type === "alerts") {
    const email = clean(data.email, 200);
    const pubs = [...new Set((Array.isArray(data.pubs) ? data.pubs : []).map((p) => clean(p, 80)).filter(Boolean))];
    // update: true is the automatic list refresh after a pub is saved or removed; it may empty the list.
    if (!EMAIL_RE.test(email) || (!pubs.length && data.update !== true) || pubs.length > 60) return json(false, 400);
    const groups = data.newsletter ? [GROUP_ALERTS, GROUP_NEWSLETTER] : [GROUP_ALERTS];
    // MailerLite text fields hold 1024 characters; keep whole pub names only.
    let followed = "";
    for (const p of pubs) {
      const next = followed ? followed + "; " + p : p;
      if (next.length > 1000) break;
      followed = next;
    }
    return (await mailerlite(env, email, groups, { followed_pubs: followed })) ? json(true) : json(false, 502);
  }

  if (data.type === "gig") {
    if (data.hp) return json(true); // honeypot: pretend success for bots
    if (!env.WP) return json(false, 503);
    const g = data.gig || {};
    const date = clean(g.s, 10);
    const title = clean(g.t, 120);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today() || !title) return json(false, 400);
    const src = clean(g.src, 300);
    const ev = {
      t: title,
      v: clean(g.v, 80),
      s: date,
      time: clean(g.time, 10),
      c: "Live music",
      src: /^https?:\/\//.test(src) ? src : "",
      added: new Date().toISOString(),
    };
    const stored = (await env.WP.get("user-events", "json")) || { events: [] };
    const events = (stored.events || []).filter((e) => (e.s || "") >= today());
    events.push(ev);
    await env.WP.put("user-events", JSON.stringify({ events }));
    return json(true);
  }

  if (data.type === "claim") {
    // A claim never changes a listing. It is stored and passed to the site owner, who verifies it by hand.
    const email = clean(data.email, 200);
    const row = {
      pub: clean(data.pub, 80),
      name: clean(data.name, 80),
      role: clean(data.role, 40),
      email,
      phone: clean(data.phone, 30),
      page: clean(data.page, 300),
      note: clean(data.note, 500),
      at: new Date().toISOString(),
      status: "pending",
    };
    if (!EMAIL_RE.test(email) || !row.pub || !row.name || row.phone.replace(/\D/g, "").length < 7) return json(false, 400);
    let stored = false;
    if (env.WP) {
      await env.WP.put("claim:" + row.at + ":" + crypto.randomUUID().slice(0, 8), JSON.stringify(row));
      stored = true;
    }
    const sent = await mailerlite(env, email, [GROUP_CLAIMS], {
      name: row.name, phone: row.phone, claim_pub: row.pub, claim_role: row.role, claim_page: row.page, claim_note: row.note,
    });
    return stored || sent ? json(true) : json(false, 503);
  }

  return json(false, 400);
}

export function onRequest() {
  return json(false, 405);
}
