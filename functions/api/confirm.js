// The link in the "One tap to confirm" email lands here. Opening it shows a small page that finishes the job.
// (The page does the confirming, not the link itself, so email scanners that open links don't confirm things by accident.)
import { GROUP, clean, count, followed, json, ml, moderation, sameSite, sha, storedGigs, subscriber, token } from "../../lib/guard.js";

export function onRequestGet({ request }) {
  const t = (new URL(request.url).searchParams.get("t") || "").replace(/[^a-f0-9]/g, "").slice(0, 40);
  const html = `<!DOCTYPE html><html lang="en-IE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Confirm | WaterfordPubs.ie</title><link rel="icon" type="image/png" href="/icons/favicon.png"><link rel="stylesheet" href="/assets/site.css?v=8">
<script>try{var th=localStorage.getItem("wp_theme");if(th==="light"||th==="dark")document.documentElement.setAttribute("data-theme",th)}catch(e){}</script></head>
<body><header class="bar"><div class="wrap"><a class="brand" href="/" aria-label="WaterfordPubs.ie home"><img src="/icons/icon-192.png" alt="" width="36" height="36"><span>Waterford<b>Pubs</b>.ie</span></a></div></header>
<main><header class="ph"><div class="wrap"><h1 id="h">One moment</h1><p id="p">Confirming that for you.</p></div></header>
<div class="wrap" style="padding:28px 16px 60px"><a class="btn" id="go" href="/" hidden>See what's on tonight</a><noscript><p>Please switch on JavaScript in your browser, then open the link again.</p></noscript></div></main>
<script>(function(){var h=document.getElementById("h"),p=document.getElementById("p"),go=document.getElementById("go");
function show(a,b,link,label){h.textContent=a;p.textContent=b;if(link){go.href=link;go.textContent=label}go.hidden=false}
fetch("/api/confirm",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({t:"${t}"})}).then(function(r){return r.json()}).then(function(d){
if(d.alert){try{localStorage.setItem("wp_alert_email",d.alert.email);localStorage.setItem("wp_alert_key",d.alert.key);localStorage.removeItem("wp_alert_pending")}catch(e){}}
show(d.title||"That didn't work",d.text||"Please try again from the site.",d.link,d.label)}).catch(function(){show("That didn't work","Please check your connection and open the link again.")})})()</script>
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" } });
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json(false, 403);
  let t = "";
  try { t = String((await request.json()).t || "").replace(/[^a-f0-9]/g, ""); } catch (e) { /* handled below */ }
  const gone = { ok: false, title: "This link has been used", text: "Each link works once and lasts 7 days. If you still need to, send the form again from the site." };
  if (t.length !== 40 || !env.WP) return json(gone);
  const p = await env.WP.get("pend:" + t, "json");
  if (!p) return json(gone);
  await env.WP.delete("pend:" + t);
  const email = p.email, d = p.payload || {};

  if (p.kind === "newsletter") {
    if (!(await subscriber(env, email, [GROUP.newsletter]))) return json(retry(env, t, p));
    await count(env, "newsletter");
    return json({ ok: true, title: "You're in", text: "See you Thursday. One short email a week with the weekend ahead in Waterford." });
  }

  if (p.kind === "alerts") {
    if (!(await subscriber(env, email, d.newsletter ? [GROUP.alerts, GROUP.newsletter] : [GROUP.alerts], { followed_pubs: followed(d.pubs) }))) return json(retry(env, t, p));
    const key = token();
    await env.WP.put("akey:" + (await sha(email)), key);
    await count(env, "alerts");
    return json({ ok: true, title: "Gig alerts are on", text: "We'll email you when one of your saved pubs announces something new. Pubs you save or remove on this device update your alerts automatically.", alert: { email, key } });
  }

  if (p.kind === "gig") {
    const mod = await moderation(env, request);
    const trusted = mod.trusted.some((x) => x.h === d.by);
    const held = !trusted && d.flags && d.flags.length > 0;
    const ev = { ...d.gig, id: "g" + token().slice(0, 10), added: new Date().toISOString(), by: d.by, st: held ? "held" : "live", ...(held ? { flags: d.flags } : {}) };
    const events = await storedGigs(env);
    events.push(ev);
    await env.WP.put("user-events", JSON.stringify({ events }));
    if (held) {
      // Pass it to the scheduled check: this sender's waiting gigs, on their MailerLite record.
      const mine = events.filter((e) => e.by === d.by && e.st === "held" && !mod.approve.has(e.id) && !mod.remove.has(e.id)).slice(-4)
        .map((e) => ({ id: e.id, t: e.t, v: e.v, s: e.s, time: e.time, src: clean(e.src, 120), why: (e.flags || []).join("; ").slice(0, 90) }));
      let q = JSON.stringify(mine);
      while (q.length > 1000 && mine.length > 1) { mine.shift(); q = JSON.stringify(mine); }
      await subscriber(env, email, [GROUP.check], { wp_gig_queue: q.slice(0, 1000) });
    }
    await count(env, held ? "gig_held" : "gig_live");
    return json(held
      ? { ok: true, title: "Thanks, we have it", text: "We give some gigs a quick check before they show. Yours should be up within a few hours.", link: "/whats-on", label: "See what's on" }
      : { ok: true, title: "Your gig is live", text: ev.t + " at " + ev.v + " is now on WaterfordPubs.ie.", link: "/whats-on", label: "See it on the site" });
  }

  if (p.kind === "claim") {
    const row = { ...d, at: new Date().toISOString(), status: "pending", confirmed: true };
    await env.WP.put("claim:" + row.at + ":" + token().slice(0, 8), JSON.stringify(row));
    await subscriber(env, email, [GROUP.claims], { name: row.name, phone: row.phone, claim_pub: row.pub, claim_role: row.role, claim_page: row.page, claim_note: row.note });
    await count(env, "claim");
    return json({ ok: true, title: "Thanks, " + row.name.split(" ")[0], text: "We'll contact " + row.pub + " to confirm before anything changes on the listing." });
  }
  return json(gone);
}

// If MailerLite was unreachable, put the request back so the same link can be tried again.
function retry(env, t, p) {
  env.WP.put("pend:" + t, JSON.stringify(p), { expirationTtl: 3 * 86400 }).catch(() => {});
  return { ok: false, title: "That didn't go through", text: "Something went wrong on our side. Please open the link again in a minute." };
}
