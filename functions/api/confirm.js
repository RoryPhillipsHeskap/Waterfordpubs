// The link in the "One tap to confirm" email lands here. Opening it shows a small page that finishes the job.
// (The page does the confirming, not the link itself, so email scanners that open links don't confirm things by accident.)
import { apply, deviceKey, json, sameSite } from "../../lib/guard.js";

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
if(d.me){try{localStorage.setItem("wp_me",JSON.stringify(d.me));if(d.alerts){localStorage.setItem("wp_alert_email",d.me.e);localStorage.removeItem("wp_alert_pending")}}catch(e){}}
show(d.title||"That didn't work",d.text||"Please try again from the site.",d.link,d.label)}).catch(function(){show("That didn't work","Please check your connection and open the link again.")})})()</script>
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" } });
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json(false, 403);
  let t = "";
  try { t = String((await request.json()).t || "").replace(/[^a-f0-9]/g, ""); } catch (e) { /* handled below */ }
  const gone = { ok: false, title: "This link has expired", text: "Links last 7 days. If you still need to, send the form again from the site and we'll email you a new one." };
  if (t.length !== 40 || !env.WP) return json(gone);
  const c = await env.WP.get("conf:" + t, "json");
  if (!c) return json(gone);
  const me = { e: c.email, k: await deviceKey(env, c.h, true) };
  const q = (await env.WP.get("q:" + c.h, "json")) || [];
  if (!q.length) return json({ ok: true, me, title: "You're all set", text: "Nothing was waiting on this link. This device is confirmed, so anything you send us from it goes straight through." });
  await env.WP.delete("q:" + c.h);
  const done = [], failed = [];
  for (const item of q) {
    const r = await apply(env, request, c.email, c.h, item);
    (r.ok ? done : failed).push({ item, r });
  }
  if (failed.length) await env.WP.put("q:" + c.h, JSON.stringify(failed.map((x) => x.item)), { expirationTtl: 7 * 86400 });
  if (!done.length) return json({ ...failed[0].r, me });
  const last = done[done.length - 1].r;
  return json(done.length === 1 && !failed.length
    ? { ...last, me, alerts: !!last.alerts }
    : { ok: true, me, alerts: done.some((x) => x.r.alerts), title: "All confirmed", text: done.map((x) => x.r.title + ". " + x.r.text).join(" "), link: last.link, label: last.label });
}
