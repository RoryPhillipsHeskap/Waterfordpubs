// WaterfordPubs.ie form handler (Cloudflare Pages Function). The rules live in lib/guard.js.
// Every form works the same way: check it's a person, check what was typed, then email a one-time link.
// Nothing is saved to a list, shown on the site or passed on until that link is used (see functions/api/confirm.js).
import { EMAIL_RE, followed, pubNames, allowed, clean, count, gigKey, human, json, park, publicGigs, screenGig, sameSite, sha, storedGigs, subscriber, today, token } from "../../lib/guard.js";

async function pubsList(env, request) {
  try { return (await (await env.ASSETS.fetch(new URL("/data/pubs.json", request.url))).json()).pubs || []; } catch (e) { return []; }
}
async function listedEvents(env, request) {
  try { return (await (await env.ASSETS.fetch(new URL("/data/events.json", request.url))).json()).events || []; } catch (e) { return []; }
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json(false, 403);
  if (+(request.headers.get("Content-Length") || 0) > 6000) return json(false, 413);
  let data;
  try { data = JSON.parse((await request.text()).slice(0, 6000)); } catch (e) { return json(false, 400); }
  if (!data || typeof data !== "object") return json(false, 400);
  const type = data.type;
  if (data.hp) return json({ ok: true, confirm: true }); // hidden trap field: pretend it worked

  // The quiet refresh of someone's saved-pub list carries the private key their confirmed sign-up was given.
  if (type === "alerts" && data.update === true) {
    const email = clean(data.email, 200).toLowerCase();
    if (!EMAIL_RE.test(email) || !env.WP) return json(false, 400);
    const key = await env.WP.get("akey:" + (await sha(email)));
    if (!key || key !== data.key) return json(false, 403);
    if (!(await allowed(env, request, 30))) return json(false, 429);
    return (await subscriber(env, email, null, { followed_pubs: followed(data.pubs) })) ? json(true) : json(false, 502);
  }

  if (!(await human(env, request, data.ts))) return json({ ok: false, why: "check" }, 403);
  if (!(await allowed(env, request))) return json(false, 429);

  if (type === "report") {
    const text = clean(data.text, 400);
    if (text.length < 8) return json(false, 400);
    const email = clean(data.email, 200);
    const report = { id: "r" + token().slice(0, 8), at: new Date().toISOString(), page: clean(data.page, 80).replace(/[^\w/.\-?=&%]/g, ""), text, email: EMAIL_RE.test(email) ? email : "" };
    if (!env.WP) return json(false, 503);
    await count(env, "report", { report, request });
    return json(true);
  }

  const email = clean(data.email, 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return json({ ok: false, why: "email" }, 400);
  if (!env.WP) return json(false, 503);
  const sent = (ok) => (ok ? json({ ok: true, confirm: true }) : json(false, 502));

  if (type === "newsletter") return sent(await park(env, "newsletter", email, "get the Thursday round-up", {}));

  if (type === "alerts") {
    const pubs = pubNames(data.pubs);
    if (!pubs.length || pubs.length > 60) return json(false, 400);
    return sent(await park(env, "alerts", email, "get gig alerts for the pubs you saved", { pubs, newsletter: !!data.newsletter }));
  }

  if (type === "gig") {
    const pubs = await pubsList(env, request);
    const res = screenGig(data.gig, pubs);
    if (res.error) return json({ ok: false, why: res.error }, 400);
    const stored = await storedGigs(env);
    if (stored.length >= 400) return json(false, 503);
    const k = gigKey(res.gig);
    const live = (await listedEvents(env, request)).concat(await publicGigs(env, request));
    if (live.some((e) => gigKey(e) === k)) return json({ ok: true, dup: true });
    const by = await sha(email);
    if (stored.filter((e) => e.by === by && Date.parse(e.added) > Date.now() - 86400e3).length >= 5) res.flags.push("many gigs from one sender in a day");
    return sent(await park(env, "gig", email, "add your gig, " + res.gig.t, { gig: res.gig, flags: res.flags, by }));
  }

  if (type === "claim") {
    const row = { pub: clean(data.pub, 80), name: clean(data.name, 80), role: clean(data.role, 40), email, phone: clean(data.phone, 30), page: clean(data.page, 300), note: clean(data.note, 500) };
    const pubs = await pubsList(env, request);
    if (!row.name || row.phone.replace(/\D/g, "").length < 7 || !pubs.some((p) => p.n === row.pub)) return json(false, 400);
    return sent(await park(env, "claim", email, "claim the page for " + row.pub, row));
  }

  return json(false, 400);
}

export function onRequest() {
  return json(false, 405);
}
