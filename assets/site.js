/* WaterfordPubs.ie front end. Draws each page from the data files. The server (lib/render.js) has already sent the page's
   title, heading and a plain listing; this replaces the plain listing with the full page. */
(function () {
  "use strict";
  var DW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], DL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var LIVE = /(^|\.)waterfordpubs\.(ie|pages\.dev)$/.test(location.hostname);
  var R = window.__ROUTE || null, PAGE = !R ? "home" : R.type === "page" ? R.slug : R.type;
  function $(i) { return document.getElementById(i); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dt(s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  function add(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function url(u) { return /^(https?:\/\/|\/assets\/|\/advertise$)/.test(u || "") ? esc(u) : "/whats-on"; }
  function slug(n) { return String(n).toLowerCase().replace(/&/g, " and ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* "Tonight" runs until 5am, the same as the server. */
  var REAL = new Date(), now = new Date(REAL.getTime() - 5 * 3600e3), today = iso(now), tomorrow = iso(add(now, 1));
  var DAY = REAL.getHours() >= 5 && REAL.getHours() < 17, TN = DAY ? "Today" : "Tonight";
  var sel = PAGE === "night" && R.slug === "tomorrow" ? tomorrow : today, pick = "2w", cat = "Everything", feat = "All", area = "All", q = "", pq = "", showAll = false;
  var ALL = [], RUNS = [], PUBS = [], FX = [], BLUES = {}, EV = [], SAVED = [];
  /* Demo featured pub. Not a real pub and not in the data files: it only exists on its own page, so owners can see a featured listing. */
  var DEMO = { n: "The Example Arms", a: "1 Example Street", ar: "City centre", demo: 1, featured: 1, verified: 1, d: "A demo listing. This is how a featured pub looks on WaterfordPubs.ie.", f: ["Live music", "Food", "Sport on TV", "Trad", "Outdoor seating"], facts: ["Live music every Friday and Saturday", "Food served daily, 12pm to 9pm", "All the big matches on six screens", "Heated beer garden", "Function room for parties, free to book"], hours: "Mon to Thu 12pm to 11:30pm, Fri and Sat 12pm to 12:30am, Sun 12:30pm to 11pm", img: "/assets/demo-photo.jpg", book: "/advertise", menu: "/advertise", tel: "demo", gallery: ["/assets/demo-g0.jpg", "/assets/demo-g1.jpg", "/assets/demo-g2.jpg", "/assets/demo-g3.jpg"] };
  try { SAVED = JSON.parse(localStorage.getItem("wp_saved") || "[]"); } catch (e) { SAVED = []; }

  var WANT = [
    { k: "music", slug: "live-music", l: "Live music", s: "Bands, singers and a bit of a buzz", v: "Grab a spot near the front. These are the places with someone playing.", cats: ["Live music", "Trad", "DJ"], any: ["Live music", "Trad"] },
    { k: "sport", slug: "watch-the-match", l: "Watch the match", s: "Big screens and a proper atmosphere", v: "Screens you can actually see, and people who care about the result.", any: ["Sport on TV"], fx: 1 },
    { k: "food", slug: "pub-food", l: "Good food", s: "From pub grub to a proper dinner", v: "Places where the kitchen is as good a reason to go as the bar.", any: ["Food"] },
    { k: "pool", slug: "pool-tables", l: "Pool and a match", s: "A few frames with the game on", v: "Rack them up. These have a table, and the first ones have the match on as well.", all: ["Pool & games", "Sport on TV"], any: ["Pool & games"], fx: 1 },
    { k: "trad", slug: "trad-sessions", l: "Trad session", s: "Fiddles, pints and a sing-song", v: "Pull up a stool. No ticket needed, just turn up and listen.", cats: ["Trad"], any: ["Trad"] },
    { k: "quiz", slug: "pub-quiz", l: "Quiz or karaoke", s: "Something to get stuck into", v: "For when you'd rather be doing something than just sitting there.", cats: ["Quiz"], any: ["Quiz", "Karaoke"] },
    { k: "late", slug: "late-bars", l: "A late one", s: "Late bars, DJs and dancing", v: "For when nobody wants to go home yet.", cats: ["DJ"], any: ["Late bar", "Nightclub"] },
    { k: "sunday", slug: "sunday-dinner", l: "Sunday dinner", s: "Carveries, roasts and Sunday lunch", v: "A proper dinner without the washing-up. Times are what each place publishes, so ring ahead for a big group.", any: ["Sunday dinner"] },
    { k: "quiet", slug: "quiet-pint", l: "A quiet pint", s: "Snugs, open fires, old-school bars", v: "Old wood, a fire if you're lucky, and room to hear each other talk.", any: ["Historic", "Open fire"] }
  ];
  var HOODS = { "John Street": "The busy end of town. Late bars, sports bars and the Apple Market.", "Viking Triangle": "Cocktails, rooftops and live music beside Reginald's Tower.", "The Quay": "Hotel bars and old favourites along the river.", "Ballybricken": "Proper locals up on the Hill, with sport and weekend bands.", "City centre": "Historic pubs, craft beer and quiet snugs.", "Dunmore Road": "Food-led locals out the road, handy for a midweek quiz.", "Suburbs": "Neighbourhood pubs where everybody knows everybody.", "Ferrybank": "Across the bridge, on the north side of the river.", "Nearby": "A short spin outside the city.", "Hotel bars": "Hotel bars around the city.", "City": "Elsewhere in the city." };

  /* ---------- small helpers ---------- */
  function has(p, list) { return list.some(function (x) { return p.f.indexOf(x) >= 0; }); }
  function matches(w) { var best = w.all ? PUBS.filter(function (p) { return w.all.every(function (x) { return p.f.indexOf(x) >= 0; }); }) : []; var rest = PUBS.filter(function (p) { return has(p, w.any) && best.indexOf(p) < 0; }); return { best: best, all: best.concat(rest) }; }
  function pubFor(v) { return PUBS.filter(function (p) { return v.indexOf(p.n) === 0; })[0]; }
  function pubHref(p) { return "/pub/" + slug(p.n); }
  function where(p) { return esc(p.a) + (p.ar !== "City" && p.a.indexOf(p.ar) < 0 ? " &middot; " + esc(p.ar) : ""); }
  function maps(n) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(n + ", Waterford, Ireland"); }
  /* Directions open a map on the page; the phone's own maps app only opens if they tap Walk or Drive. */
  function dirLink(cls, n) { return '<a class="' + cls + '" href="' + maps(n) + '" target="_blank" rel="noopener" data-dir="' + esc(n) + '">Directions</a>'; }
  function openDir(v) {
    var p = PUBS.filter(function (x) { return v.indexOf(x.n) === 0; })[0], n = p ? p.n : v, ad = p && p.a && p.a !== "Waterford City" ? p.a : "";
    var q = n + (ad ? ", " + ad : "") + ", Waterford, Ireland", Q = encodeURIComponent(q);
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    var go = function (mode) { return ios ? "https://maps.apple.com/?daddr=" + Q + "&dirflg=" + (mode === "walking" ? "w" : "d") : "https://www.google.com/maps/dir/?api=1&destination=" + Q + "&travelmode=" + mode; };
    sheet(esc(n), esc((ad ? ad + ", " : "") + "Waterford City"),
      '<iframe class="gmap dmap" title="Map showing ' + esc(n) + '" src="https://www.google.com/maps?q=' + Q + '&z=16&output=embed"></iframe>' +
      '<div class="btns" style="margin-top:16px"><a class="btn" href="' + go("walking") + '" target="_blank" rel="noopener">Walk there</a><a class="btn line" href="' + go("driving") + '" target="_blank" rel="noopener">Drive there</a></div>' +
      '<p class="fine" style="margin-top:12px">The map stays here. Walk there or Drive there opens step-by-step directions in your ' + (ios ? "Maps app" : "maps app") + '.</p>');
  }
  function cal(e) { var a = e.s.replace(/-/g, ""), b = iso(add(dt(e.s), 1)).replace(/-/g, ""); return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(e.t) + "&dates=" + a + "/" + b + "&location=" + encodeURIComponent(e.v + ", Waterford"); }
  function share(text, path) { var u = (LIVE ? location.origin : "https://waterfordpubs.ie") + path; if (navigator.share) { navigator.share({ text: text, url: u }).catch(function () { }); } else window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + u), "_blank", "noopener"); }
  function dayLabel(s) { if (s === today) return TN; if (s === tomorrow) return "Tomorrow"; var d = dt(s); return DW[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()]; }
  function dayWord(s) { return s === today ? TN : s === tomorrow ? "Tomorrow" : DL[dt(s).getDay()]; }
  function longDate(s) { var d = dt(s); return DL[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()]; }
  function niceDate(s) { var d = dt(s); return s === iso(REAL) ? "today" : s === iso(add(REAL, -1)) ? "yesterday" : d.getDate() + " " + MO[d.getMonth()]; }
  function weekend() { var wd = now.getDay(), on = wd === 5 || wd === 6 || wd === 0, st = on ? now : add(now, 5 - wd), en = wd === 0 ? now : on ? add(now, 7 - wd) : add(st, 2); return [iso(st), iso(en)]; }
  function startMin(t) { if (!t) return null; if (/^late/i.test(t)) return 23 * 60; var m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(t); if (!m) return null; return (+m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + (+m[2] || 0); }
  /* Live touch: is this on right now, or about to start? */
  function status(e) {
    if (e.s !== today || e.e) return null; var st = startMin(e.time); if (st == null) return null;
    var n = new Date(), cur = n.getHours() * 60 + n.getMinutes(); if (n.getHours() < 5) cur += 1440; if (st < 300) st += 1440;
    var d = st - cur; return d <= 0 && d > -150 ? { now: 1, t: "On now" } : d > 0 && d <= 90 ? { t: "Starts in " + d + " min" } : null;
  }

  /* Over for today: started before the current hour and not still on (Rory, 11 Dec 2026). Untimed and multi-day events always stay. */
  function gone(e) {
    if (e.s !== today || e.e) return false; var st = startMin(e.time); if (st == null) return false;
    var n = new Date(), h = n.getHours(); if (h < 5) h += 24; if (st < 300) st += 1440;
    if (Math.floor(st / 60) >= h) return false; var s = status(e); return !(s && s.now);
  }

  /* ---------- saved (same storage key as always: wp_saved) ---------- */
  function isSaved(id) { return SAVED.indexOf(id) >= 0; }
  function toggle(id) { var i = SAVED.indexOf(id); if (i >= 0) SAVED.splice(i, 1); else SAVED.push(id); try { localStorage.setItem("wp_saved", JSON.stringify(SAVED)); } catch (e) { } savedCount(); if (id.indexOf("p|") === 0) alertSyncSoon(); }
  /* Gig alerts: once someone has signed up on this device, keep their pub list in step with their saved pubs. */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } }
  var alertT = null;
  function alertSyncSoon() { if (!lsGet("wp_alert_email")) return; lsSet("wp_alert_pending", "1"); clearTimeout(alertT); alertT = setTimeout(alertSync, 5000); }
  function alertSync() {
    var em = lsGet("wp_alert_email"), ak = me().k; if (!em || !ak || String(me().e).toLowerCase() !== em.toLowerCase() || !lsGet("wp_alert_pending")) return;
    var pubs = SAVED.filter(function (s) { return s.indexOf("p|") === 0; }).map(function (s) { return s.slice(2); });
    fetch("/api/submit", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "alerts", email: em, pubs: pubs, update: true, key: ak }) })
      .then(function (r) { if (r.ok) lsSet("wp_alert_pending", null); }).catch(function () { });
  }
  window.addEventListener("pagehide", function () { if (alertT) { clearTimeout(alertT); alertT = null; alertSync(); } });
  function savedCount() { $("savedn").textContent = SAVED.length ? SAVED.length : ""; $("savedb").setAttribute("aria-label", "Saved" + (SAVED.length ? ", " + SAVED.length : "")); }
  function eid(e) { return "e|" + e.t + "|" + e.v + "|" + e.s; }
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z"/></svg>';
  function heart(id, label, text) { return '<button class="heart" type="button" data-h="' + esc(id) + '" aria-pressed="' + isSaved(id) + '" aria-label="Save ' + esc(label) + '">' + HEART + (text ? "<span>" + (isSaved(id) ? "Saved" : "Save") + "</span>" : "") + "</button>"; }

  /* ---------- illustrations: navy, blue and white only ---------- */
  /* Every pub gets its own painted sign, generated from its name. A real photo (p.img) drops in over it. */
  function signArt(p, thumb) {
    var h = hash(p.n), N = "#0b2147", B = "#1f6fe5", L = "#cfe0ff", W = "#ffffff", pal = [[N, B], [B, N], [B, W], [N, L], [L, B]][h % 5], bg = pal[0], fg = pal[1];
    var words = p.n.replace(/^The /, "").replace(/[^A-Za-z0-9& ]/g, "").split(/\s+/).filter(function (w) { return !/^(bar|and|on|the|of|&)$/i.test(w); });
    var ini = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || p.n).slice(0, 2)).toUpperCase(), k = (h >> 4) % 5, i, s;
    s = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" ' + (thumb ? 'aria-hidden="true"' : 'role="img" aria-label="Illustrated sign for ' + esc(p.n) + '"') + '><rect width="400" height="300" fill="' + bg + '"/>';
    if (k === 0) for (i = 0; i < 10; i++) s += '<rect x="' + (i * 44 - 10) + '" y="0" width="22" height="300" fill="' + fg + '"/>';
    if (k === 1) for (i = -6; i < 14; i++) s += '<path d="M' + (i * 44) + " 320L" + (i * 44 + 300) + ' -20" stroke="' + fg + '" stroke-width="18"/>';
    if (k === 2) for (i = 9; i > 0; i--) s += '<circle cx="200" cy="150" r="' + (i * 30) + '" fill="' + (i % 2 ? fg : bg) + '"/>';
    if (k === 3) for (i = 0; i < 18; i++) { var a = i * Math.PI / 9, b = a + Math.PI / 18; s += '<path d="M200 150L' + (200 + 400 * Math.cos(a)).toFixed(0) + " " + (150 + 400 * Math.sin(a)).toFixed(0) + "L" + (200 + 400 * Math.cos(b)).toFixed(0) + " " + (150 + 400 * Math.sin(b)).toFixed(0) + 'Z" fill="' + fg + '"/>'; }
    if (k === 4) for (i = 0; i < 9; i++) s += '<path d="M-20 ' + (i * 38 + 6) + 'q35 -22 70 0t70 0t70 0t70 0t70 0t70 0t70 0" fill="none" stroke="' + fg + '" stroke-width="11"/>';
    var sh = (h >> 8) % 3, plate = bg === W || bg === L ? N : W, ink = plate === W ? N : W;
    s += (thumb ? '<g class="plate">' : '</svg><svg class="plate" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">') + (sh === 0 ? '<circle cx="200" cy="150" r="96" fill="' + plate + '" stroke="' + ink + '" stroke-width="6"/><circle cx="200" cy="150" r="82" fill="none" stroke="' + ink + '" stroke-width="2"/>'
      : sh === 1 ? '<path d="M112 62h176v96c0 52-44 78-88 92-44-14-88-40-88-92z" fill="' + plate + '" stroke="' + ink + '" stroke-width="6"/>'
        : '<rect x="96" y="76" width="208" height="148" fill="' + plate + '" stroke="' + ink + '" stroke-width="6"/><rect x="108" y="88" width="184" height="124" fill="none" stroke="' + ink + '" stroke-width="2"/>');
    s += '<text x="200" y="' + (sh === 1 ? 172 : 184) + '" text-anchor="middle" font-family="Archivo,Arial Narrow,sans-serif" font-stretch="62%" font-weight="900" font-size="' + (ini.length > 1 ? 104 : 120) + '" fill="' + ink + '">' + esc(ini) + "</text>" + (thumb ? "</g>" : "") + "</svg>";
    return s + (p.img ? '<img src="' + url(p.img) + '" alt="' + (thumb ? "" : esc(p.n)) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove(\'hasph\');this.remove()">' : "");
  }
  function pintArt(n) {
    var b = "", glass = "M22 22Q70 36 118 22L108 170Q70 184 32 170Z"; for (var i = 0; i < 7; i++) b += '<circle class="bub" style="--i:' + i + '" cx="' + (40 + i * 10) + '" cy="' + (166 - (i % 3) * 8) + '" r="2" fill="#fff"/>';
    return '<svg class="pint" viewBox="0 0 140 196" role="img" aria-label="' + n + (n == 1 ? ' event' : ' events') + ' on"><defs><clipPath id="gl"><path d="' + glass + '"/></clipPath>' +
      '<linearGradient id="gs" x1="0" x2="1"><stop offset="0" stop-color="#050e22"/><stop offset=".3" stop-color="#14356f"/><stop offset=".55" stop-color="#0b2147"/><stop offset="1" stop-color="#030916"/></linearGradient>' +
      '<linearGradient id="gh" x1="0" x2="1"><stop offset="0" stop-color="#cfdcf5"/><stop offset=".35" stop-color="#ffffff"/><stop offset="1" stop-color="#bfd0ee"/></linearGradient></defs>' +
      '<ellipse cx="70" cy="186" rx="44" ry="6" fill="#0b2147" opacity=".35"/><g clip-path="url(#gl)"><rect width="140" height="196" fill="#fff" opacity=".12"/><rect class="stout" x="0" y="52" width="140" height="140" fill="url(#gs)"/><rect class="head" x="0" y="14" width="140" height="42" fill="url(#gh)"/>' + b + "</g>" +
      '<ellipse class="head" cx="70" cy="24" rx="46" ry="8" fill="#fff"/><path d="' + glass + '" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="70" cy="23" rx="48" ry="9" fill="none" stroke="#fff" stroke-width="4"/>' +
      '<path d="M36 46L42 158" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".3"/><text id="pintn" x="72" y="108" text-anchor="middle" font-size="50">' + n + '</text><text id="pintw" x="71" y="128" text-anchor="middle" font-size="11.5">' + (n == 1 ? 'EVENT' : 'EVENTS') + '</text><text x="71" y="143" text-anchor="middle" font-size="11.5">ON</text></svg>';
  }

  /* ---------- rows ---------- */
  function tile(e, byDate) {
    if (byDate) { var d = dt(e.s); return '<span class="t">' + d.getDate() + "<small>" + (e.s === today ? "TODAY" : DW[d.getDay()].toUpperCase() + " " + MO[d.getMonth()].toUpperCase()) + "</small></span>"; }
    var m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i.exec(e.time || "");
    return m ? '<span class="t' + (m[2] ? " s" : "") + '">' + m[1] + (m[2] ? ":" + m[2] : "") + "<small>" + m[3].toUpperCase() + "</small></span>" : '<span class="t w">' + esc(e.time || "Time TBC") + "</span>";
  }
  function evRow(e, i, o) {
    o = o || {}; var st = status(e), p = pubFor(e.v), d = dt(e.s);
    var meta = (o.date ? esc(o.range || e.time || "Time to be confirmed") + " &middot; " : "") + (o.noVenue ? "" : (p ? '<a href="' + pubHref(p) + '">' + esc(e.v) + "</a>" : esc(e.v)) + " &middot; ") + esc(e.c) + (e.d ? " &middot; " + esc(e.d) : "");
    return '<article class="ev" style="--i:' + i + '">' + tile(e, o.date) + "<div>" + (st ? '<span class="stick">' + (st.now ? "<i></i>" : "") + st.t + "</span><br>" : "") +
      (p && !o.noVenue ? '<a class="lnk" href="' + pubHref(p) + '">' + esc(e.t) + "</a>" : '<span class="lnk">' + esc(e.t) + "</span>") + '<span class="v">' + meta + "</span>" +
      (e.free ? '<span class="tag">Free</span>' : "") + (e.tix ? '<span class="tag">Tickets</span>' : "") + (e.weekly ? '<span class="tag">Every week, worth a quick check</span>' : "") +
      "</div>" + heart(eid(e), e.t) +
      (o.lean ? "" : '<div class="acts"><a class="act" href="' + url(e.src) + '" target="_blank" rel="noopener">' + (e.tix ? "Tickets" : "Event info") + '</a>' + dirLink("act", e.v) + '<a class="act" href="' + cal(e) + '" target="_blank" rel="noopener" aria-label="Add to calendar">Calendar</a>' +
        '<button class="act" type="button" data-st="' + esc(e.t + " at " + e.v + ", " + DW[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()] + (e.time ? ", " + e.time : "")) + '" data-sp="' + (p ? pubHref(p) : e.s === today ? "/tonight" : "/") + '">Share</button></div>') + "</article>";
  }
  function pubRow(p, i, note, noThumb) {
    return '<article class="prow' + (noThumb ? " nt" : "") + '" style="--i:' + i + '">' + (noThumb ? "" : '<a class="sign" href="' + pubHref(p) + '" tabindex="-1" aria-hidden="true">' + signArt(p, 1) + "</a>") + "<div>" +
      (p.featured ? '<span class="tag pd">' + (Date.now() < Date.parse("2027-03-01") ? "Featured" : "Featured &middot; paid spot") + '</span> ' : "") + (note ? '<span class="stick">' + esc(note) + "</span><br>" : "") +
      '<a class="lnk" href="' + pubHref(p) + '">' + esc(p.n) + "</a>" + (p.verified ? ' <span class="tag">Verified by the pub</span>' : "") + '<span class="v">' + where(p) + "</span>" + (p.d ? '<span class="v">' + esc(p.d) + "</span>" : "") +
      (p.f.length ? '<span class="v">' + esc(p.f.slice(0, 4).join(" · ")) + "</span>" : "") + "</div>" + heart("p|" + p.n, p.n) + "</article>";
  }
  function fxRow(f) { var d = dt(f.s); return '<div class="match' + (/Waterford/.test(f.t) ? " wfc" : "") + '"><div class="kt">' + esc(f.time) + "<small>" + (f.s === today ? "Today" : DW[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()]) + "</small></div><div><b>" + esc(f.t) + '</b><div class="v">' + esc(f.comp) + "</div></div></div>"; }
  function dayKeys(id, n) { var h = ""; for (var i = 0; i < n; i++) { var d = add(now, i), k = iso(d); h += '<button type="button" style="--i:' + i + '" data-d="' + k + '" aria-pressed="' + (k === sel) + '" title="' + esc(longDate(k)) + '">' + (i === 0 ? TN : DW[d.getDay()]) + "<b>" + d.getDate() + "</b></button>"; } return '<div class="daybox" id="' + id + '" role="group" aria-label="Pick a day">' + h + "</div>"; }
  function chips(id, label, list, cur) { return '<div class="chips" id="' + id + '" role="group" aria-label="' + label + '">' + list.map(function (x) { return '<button class="chip" type="button" data-c="' + esc(x) + '" aria-pressed="' + (x === cur) + '">' + esc(x) + "</button>"; }).join("") + "</div>"; }

  /* ---------- shared blocks ---------- */
  function moodsBlock() { return '<section class="sec"><h2 class="c">What are you after?<small>Pick a mood. We\'ll do the thinking.</small></h2><ol class="moods rv">' + WANT.map(function (w, i) { return '<li style="--i:' + i + '"><a href="/' + w.slug + '"><span class="l c">' + esc(w.l) + '</span><span class="n c">' + matches(w).all.length + '</span><span class="s">' + esc(w.s) + "</span></a></li>"; }).join("") + "</ol></section>"; }
  function weekendBlock() {
    var w = weekend(), days = [], d = w[0]; while (d <= w[1]) { days.push(d); d = iso(add(dt(d), 1)); }
    return '<section class="sec rv" id="weekend"><h2 class="c">' + (now.getDay() === 0 ? "Next up" : "This weekend") + "<small>The pick of Friday to Sunday.</small></h2><div class=\"wk\">" + days.map(function (day) { var evs = ALL.filter(function (e) { return e.s === day; }), top = evs.filter(function (x) { return !x.weekly; }).concat(evs.filter(function (x) { return x.weekly; })).slice(0, 4), dd = dt(day);
      return '<div><h3 class="c">' + DW[dd.getDay()] + " " + dd.getDate() + "<small>" + evs.length + " on</small></h3><ul>" + (top.map(function (x) { var p = pubFor(x.v); return "<li><b>" + esc(x.time || "TBC") + '</b><div><a href="' + (p ? pubHref(p) : url(x.src)) + '"' + (p ? "" : ' target="_blank" rel="noopener"') + ">" + esc(x.t) + "</a><span>" + esc(x.v) + "</span></div></li>"; }).join("") || "<li><b></b><div><span>The line-up lands here as pubs announce it.</span></div></li>") + "</ul></div>"; }).join("") + '</div><a class="cbtn" href="/this-weekend">See the whole weekend</a></section>';
  }
  function nudge() { return '<section class="nudge rv"><h2 class="c">Not sure where to go?</h2><p>Answer three quick questions and we\'ll pick the pubs for you. Or let us plan the whole night: somewhere to eat, something to see, somewhere to finish.</p><div class="btns"><button class="btn" type="button" data-act="find">Find my pub</button><button class="btn line" type="button" data-act="plan">Plan my night</button></div></section>'; }
  /* Local business spots, one advertiser each. Fill in a spot to switch it on, e.g.
     taxi: { name: "Example Cabs", line: "24 hours, city and county", tel: "051 000000", url: "https://example.ie" }
     While a spot is empty it shows one of our own promos instead. Never put a real business in without its agreement. */
  var ADS = { taxi: null, food: null };
  function spot(kind) {
    var a = ADS[kind], head = kind === "taxi" ? "Getting home?" : "After the pub";
    if (a) return '<aside class="spot rv"><span class="pl">' + head + ' &middot; paid spot</span><strong class="c">' + esc(a.name) + "</strong><span>" + esc(a.line || "") + '</span><span class="sb">' + (a.tel ? '<a class="btn" href="tel:' + esc(String(a.tel).replace(/[^0-9+]/g, "")) + '">Call ' + esc(a.tel) + "</a>" : "") + (a.url ? '<a class="btn line" href="' + url(a.url) + '" target="_blank" rel="noopener sponsored">Website</a>' : "") + "</span></aside>";
    return kind === "taxi"
      ? '<aside class="spot house rv"><span class="pl">From us</span><strong class="c">Your weekend, in one email</strong><span>Who\'s playing, where the match is and what\'s on. Every Thursday, free.</span><span class="sb"><a class="btn" href="/#subscribe">Get the Thursday email</a></span><a class="own" href="/advertise#spots">Run a taxi firm? This spot can be yours</a></aside>'
      : '<aside class="spot house rv"><span class="pl">From us</span><strong class="c">Playing a gig? List it free</strong><span>Bands, DJs and pubs can add a night in a minute.</span><span class="sb"><a class="btn" href="/add-a-gig">Add a gig</a></span><a class="own" href="/advertise#spots">Late food or takeaway? This spot can be yours</a></aside>';
  }
  function sponsor() { return '<a class="paid rv" href="/advertise"><span class="pl">Advertising &middot; paid spot &middot; example</span><span class="sign">' + signArt({ n: "Your Business" }, 1) + '</span><span><strong class="c">Your business here</strong><span>One local partner, shown on every page. See how it works.</span></span></a>'; }
  function newsletter(id, h, p) { return '<section class="coupon rv"' + (id === "nl" ? ' id="subscribe"' : "") + '><div><h2 class="c">' + h + "</h2><p>" + p + '</p></div><form data-f="newsletter" id="' + id + '"><input type="email" required placeholder="you@example.com" aria-label="Email address" autocomplete="email"><button class="btn" type="submit">Sign me up</button><div class="fine">One email a week from WaterfordPubs.ie. Unsubscribe any time. <a href="/privacy.html">Privacy</a></div><div class="msg" role="status"></div></form></section>'; }
  function nl2() { return newsletter("nl2", "Never miss a good night", "Your night out, sorted. One short email every Thursday with the weekend's music, sport and what's on.") + a2hs(); }
  function gigForm() {
    return '<section class="sec rv" id="add"><h2 class="c m">Got a gig on? Tell the town.<small>Run a pub or play in a band? List your night free. Most gigs are live within minutes.</small></h2><form class="form" data-f="gig" id="gig">' +
      '<label>What\'s on<input id="g-t" required maxlength="120" placeholder="Band, session or event name"></label><label>Where<select id="g-v">' + PUBS.map(function (p) { return "<option>" + esc(p.n) + "</option>"; }).join("") + "<option>Somewhere else</option></select></label>" +
      '<div class="f2"><label>Date<input id="g-d" type="date" required min="' + iso(REAL) + '"></label><label>Start time<input id="g-h" type="time"></label></div><label>Link to the post or tickets (optional)<input id="g-l" type="url" placeholder="https://"></label><label>Your email<input id="g-e" type="email" required autocomplete="email" placeholder="you@example.com"></label><p class="fine" style="margin:0">We email you a link to confirm it\'s you. Your email is never shown on the site.</p>' +
      '<input class="hp" id="g-x" tabindex="-1" autocomplete="off" aria-hidden="true"><div><button class="btn" type="submit">Add my gig</button></div><div class="msg" id="g-msg" role="status"></div></form></section>';
  }
  function ownerTwo() { return '<section class="two rv"><div><h3 class="c">Got a gig on?</h3><p>Run a pub or play in a band? List it free. Most gigs are live within minutes.</p><a class="btn" href="/add-a-gig">Add my gig</a></div><div><h3 class="c">Run a pub?</h3><p>Every pub is listed free. Claim your page to add hours and photos, or take a featured spot. Paid spots are always labelled.</p><a class="btn line" href="/advertise">For pub owners</a></div></section>'; }
  function a2hs() { return '<div class="a2hs" id="a2hs" hidden><img src="/icons/icon-192.png" alt="" width="44" height="44"><div><b id="a2hs-h">Save WaterfordPubs to your phone</b><span id="a2hs-t">Add it to your home screen and tonight\'s list is one tap away, just like an app.</span></div><button class="btn" id="a2hs-b" type="button" hidden>Add</button></div>'; }
  function listing(lean) { return dayKeys("days", 7) + '<h2 class="h2 u"><span id="lh"></span><small id="lc"></small></h2><div class="evs" id="evs"></div>'; }

  /* ---------- pages ---------- */
  var app = $("app");
  function drawDay(lean) {
    var dayAll = ALL.filter(function (e) { return e.s === sel; }), done = sel === today ? dayAll.filter(gone) : [], evs = dayAll.filter(function (e) { return done.indexOf(e) < 0; }), word = dayWord(sel), live = evs.filter(function (e) { var s = status(e); return s && s.now; }).length, sd = dt(sel);
    $("lh").textContent = sel === today ? TN : word; $("lc").textContent = evs.length + " on";
    $("evs").innerHTML = (evs.map(function (e, i) { return evRow(e, i, { lean: lean }); }).join("") || (done.length ? '<p class="empty">That\'s everything listed for ' + esc(word.toLowerCase()) + '. Have a look at tomorrow.</p>' : '<p class="empty">Nothing listed for ' + esc(word.toLowerCase()) + " yet. Pubs often announce late, so try another day or check back this evening.</p>")) +
      (done.length ? '<details class="earlier"><summary>Earlier ' + esc(word.toLowerCase()) + " (" + done.length + ")</summary>" + done.map(function (e, i) { return evRow(e, i, { lean: lean }); }).join("") + "</details>" : "");
    all("#days button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.d === sel); });
    if (PAGE !== "home") return;
    var w = $("word"); w.textContent = word + "?"; w.classList.toggle("long", word.length > 7);
    $("date").textContent = longDate(sel) + " · Waterford City";
    var sb = $("shtn"); if (sb) { sb.hidden = !evs.length; $("shtl").textContent = sel === today ? "Share tonight's list" : "Share " + word + "'s list"; sb.dataset.st = evs.length + (evs.length === 1 ? " thing" : " things") + " on in Waterford " + (sel === today ? "tonight" : (sel === tomorrow ? "tomorrow" : "on " + word)) + " 🍻 Pick your spot:"; sb.dataset.sp = (sel === today ? "/tonight" : sel === tomorrow ? "/tomorrow" : "/") + "?utm_source=share"; }
    var lv = $("live"); lv.hidden = !live; lv.innerHTML = "<i></i>" + live + " on right now";
    if ($("pintn")) { $("pintn").textContent = evs.length; if ($("pintw")) $("pintw").textContent = evs.length == 1 ? "EVENT" : "EVENTS"; } else $("pint").innerHTML = pintArt(evs.length);
    var gg = evs.slice(0, 2).map(function (e) { return e.t + " at " + e.v + (e.time ? " (" + e.time + ")" : ""); });
    $("hsum").textContent = evs.length ? word + " in Waterford City (" + DL[sd.getDay()] + " " + sd.getDate() + " " + MO[sd.getMonth()] + ") there " + (evs.length === 1 ? "is 1 event" : "are " + evs.length + " events") + " on, including " + (gg.length > 1 ? gg.slice(0, -1).join(", ") + (evs.length > gg.length ? ", " + gg[gg.length - 1] + " and " + (evs.length - gg.length) + " more" : " and " + gg[gg.length - 1]) : gg[0]) + "." : "";
  }
  var VIEW = {
    home: function () {
      app.innerHTML = '<div class="cols"><section id="tonight" aria-label="Listings">' + listing() + '<a class="cbtn" href="/whats-on">See the next two weeks</a></section>' + moodsBlock() + "</div>" + spot("taxi") + weekendBlock() + nudge() + spot("food") +
        newsletter("nl", "The Thursday round-up", "Every Thursday: who's playing, what's on and where the match is. Free, and short.") + ownerTwo() + a2hs();
      var big = ALL.filter(function (e) { return e.tix && e.s > today; }).slice(0, 8).map(function (e) { return "<span>" + esc(e.t) + " &middot; <b>" + esc(e.v) + "</b> &middot; " + esc(dayLabel(e.s)) + "</span>"; }).join("");
      $("tick").innerHTML = big + big; drawDay(true);
      setInterval(function () { if (sel === today && $("evs")) drawDay(true); }, 300000);
    },
    night: function () {
      if (R.slug === "this-weekend") {
        var w = weekend(), days = [], d = w[0], h = ""; while (d <= w[1]) { days.push(d); d = iso(add(dt(d), 1)); }
        days.forEach(function (day) { var evs = ALL.filter(function (e) { return e.s === day; }); h += '<h2 class="h2 u"><span>' + esc(day === today ? TN : DL[dt(day).getDay()]) + "</span><small>" + evs.length + ' on</small></h2><div class="evs">' + (evs.map(function (e, i) { return evRow(e, i); }).join("") || '<p class="empty">The line-up lands here as pubs announce it.</p>') + "</div>"; });
        app.innerHTML = h + nudge() + nl2(); return;
      }
      app.innerHTML = '<section id="tonight" aria-label="Listings">' + listing() + "</section>" + spot("taxi") + weekendBlock() + nudge() + nl2(); drawDay();
    },
    "whats-on": function () {
      app.innerHTML = '<div id="qnote"></div><div class="daybox" id="strip" role="group" aria-label="Pick a day"></div><div id="catbox"></div><h2 class="h2 u"><span>Everything that\'s on</span><small id="count"></small></h2><div class="evs" id="list"></div><div id="runs"></div>' +
        '<section class="sec rv" id="bignights"><h2 class="c m">Big nights worth booking<small>Ticketed shows coming up. These sell out, so don\'t hang about. <a href="/theatre-royal">All Theatre Royal shows</a></small></h2><div class="evs g2" style="margin-top:14px">' + (ALL.filter(function (e) { return e.tix && e.s > today; }).slice(0, 10).map(function (e, i) { return evRow(e, i, { date: 1 }); }).join("") || '<p class="empty">No ticketed shows listed right now.</p>') + "</div></section>" + gigForm() + nl2();
      if (window.__Q) $("qnote").innerHTML = '<p class="fine" style="margin-top:18px">Showing results for "' + esc(window.__Q) + '". <a href="/whats-on">Show everything</a></p>';
      drawList();
    },
    pubs: function () {
      app.innerHTML = '<label class="psearch"><span class="vh">Find a pub</span><input id="pq" type="search" placeholder="Find a pub by name or street" value="' + esc(pq) + '"><span id="pcount"></span></label><div id="filters"></div><div class="plist g2" id="publist"></div><button class="cbtn" id="showall" type="button" data-act="showall"></button>' +
        '<section class="sec" id="litesec"><h2 class="c m">More pubs, details coming</h2><ul class="lite" id="litelist"></ul></section>' + nl2();
      $("pq").addEventListener("input", function (e) { pq = e.target.value.trim().toLowerCase(); drawPubs(); }); drawPubs();
    },
    areas: function () {
      var hc = {}; PUBS.forEach(function (p) { (hc[p.ar] = hc[p.ar] || []).push(p); });
      var POS = { "Nearby": [52, 34], "Ferrybank": [232, 36], "The Quay": [150, 124], "Viking Triangle": [287, 130], "Ballybricken": [62, 172], "City centre": [176, 172], "John Street": [216, 214], "Suburbs": [80, 254], "Dunmore Road": [298, 254] }, mi = 0;
      var map = '<div class="map"><svg viewBox="0 0 360 290" role="group" aria-label="Sketch map of Waterford City areas"><path d="M-10 70C60 60 90 96 150 92S270 60 370 52L370 88C280 96 220 122 150 126S50 96 -10 108Z" fill="#1f6fe5" opacity=".38"/>' +
        '<text x="318" y="76" font-size="9" font-style="italic" fill="var(--mute)" text-anchor="middle" style="font-weight:500">River Suir</text><path d="M70 70L78 106" stroke="var(--mute)" stroke-width="5" stroke-linecap="round"/><text x="92" y="64" font-size="8" fill="var(--mute)" style="font-weight:500">Rice Bridge</text>' +
        '<g fill="none" stroke="var(--rule)" stroke-width="5" stroke-linecap="round"><path d="M95 124L250 122"/><path d="M176 132L176 160"/><path d="M190 184L212 202"/><path d="M100 172L132 172"/><path d="M240 226C262 236 270 244 284 248"/><path d="M150 186C130 214 110 232 96 244"/><path d="M228 142L262 134"/></g>' +
        Object.keys(POS).filter(function (k) { return hc[k]; }).map(function (k) { var c = POS[k], w = Math.max(60, k.length * 6.8 + 20), blue = (mi++) % 2 === 0, n = hc[k].length;
          return '<a href="#area-' + slug(k) + '" aria-label="' + esc(k) + ", " + n + ' pubs"><rect x="' + (c[0] - w / 2) + '" y="' + (c[1] - 21) + '" width="' + w + '" height="42" fill="' + (blue ? "#1f6fe5" : "#ffffff") + '" stroke="' + (blue ? "#ffffff" : "#0b2147") + '" stroke-width="2"/><text x="' + c[0] + '" y="' + (c[1] - 2) + '" text-anchor="middle" font-size="11" fill="' + (blue ? "#ffffff" : "#0b2147") + '">' + esc(k) + '</text><text x="' + c[0] + '" y="' + (c[1] + 11) + '" text-anchor="middle" font-size="9" fill="' + (blue ? "#e3eeff" : "#1557c0") + '">' + n + (n === 1 ? " pub" : " pubs") + "</text></a>"; }).join("") + "</svg></div>";
      app.innerHTML = map + '<p class="fine">Tap an area on the map or scroll down. Map is a sketch, not to scale.</p>' + Object.keys(HOODS).filter(function (k) { return hc[k]; }).map(function (k) {
        return '<section class="area rv" id="area-' + slug(k) + '"><h2 class="c"><span>' + esc(k === "City" ? "Elsewhere in the city" : k) + "</span><small>" + hc[k].length + (hc[k].length === 1 ? " pub" : " pubs") + "</small></h2><p>" + esc(HOODS[k]) + '</p><div class="plist g2">' + hc[k].map(function (p, i) { return pubRow(p, i, "", p.lite); }).join("") + "</div></section>"; }).join("") + nl2();
    },
    sport: function () {
      var bf = (BLUES.fixtures || []).filter(function (f) { return f.s >= today; }).slice(0, 4), n = PUBS.filter(function (p) { return p.f.indexOf("Sport on TV") >= 0; }).length;
      app.innerHTML = '<section class="blues" id="blues"><svg class="crest" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#fff"/><circle cx="60" cy="60" r="48" fill="#0b2147"/><path d="M60 26l9 6 11-1 3 11 9 6-5 10 5 10-9 6-3 11-11-1-9 6-9-6-11 1-3-11-9-6 5-10-5-10 9-6 3-11 11 1z" fill="#fff"/><polygon points="60,44 73,53 68,69 52,69 47,53" fill="#1f6fe5"/></svg>' +
        '<div><p class="eyebrow">Up the Blues</p><h2 class="c">Waterford FC</h2><p style="margin-top:10px;font-weight:500">' + esc(BLUES.note || "Home games at the RSC on the Cork Road.") + '</p><div class="btns"><a class="btn wh" href="https://waterfordfc.ie/" target="_blank" rel="noopener">Tickets and club news</a><a class="btn lw" href="/watch-the-match">Where to watch away days</a></div></div>' +
        "<div>" + (bf.length ? '<ul class="bfx">' + bf.map(function (f) { var d = dt(f.s); return "<li>" + esc(f.t) + "<small>" + DW[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()] + (f.time ? " · " + esc(f.time) : "") + (f.venue ? " · " + esc(f.venue) : "") + (f.comp ? " · " + esc(f.comp) : "") + "</small></li>"; }).join("") + "</ul>" : "") + "</div></section>" +
        '<section class="sec" id="screens"><h2 class="c m">Matches coming up<small>Ring ahead if it\'s a big one. The good seats go early.</small></h2><div class="fx">' + (FX.map(fxRow).join("") || '<p class="empty">No fixtures loaded.</p>') + '</div><a class="cbtn" href="/watch-the-match">See the ' + n + " pubs showing sport</a></section>" + nl2();
    },
    mood: function () {
      var w = WANT.filter(function (x) { return x.k === R.k; })[0] || WANT[0], wk = iso(add(now, 6)), m = matches(w), pubs = m.all.slice(), at = {};
      ALL.forEach(function (e) { if (e.s === today && !at[e.v]) at[e.v] = e; });
      function score(p) { return (p.featured ? 4 : 0) + (m.best.indexOf(p) >= 0 ? 2 : 0) + (at[p.n] ? 1 : 0); }
      pubs.sort(function (a, b) { return score(b) - score(a); });
      var evs = w.cats ? ALL.filter(function (e) { return w.cats.indexOf(e.c) >= 0 && e.s <= wk; }) : [], h = '<p class="fine" style="font-size:1.05rem;margin-top:22px;color:var(--ink)">' + esc(w.v) + "</p>";
      h += '<div class="chips" role="group" aria-label="Other moods">' + WANT.map(function (x) { return '<a class="chip" href="/' + x.slug + '"' + (x === w ? ' aria-current="page"' : "") + ">" + esc(x.l) + "</a>"; }).join("") + "</div>";
      if (w.fx) h += '<section class="sec"><h2 class="c m">Next matches</h2><div class="fx">' + (FX.slice(0, 4).map(fxRow).join("") || '<p class="empty">No fixtures loaded right now.</p>') + '</div><a class="cbtn" href="/sport">All the sport</a></section>';
      if (w.cats) h += '<section class="sec"><h2 class="c m">On this week</h2><div class="evs g2" style="margin-top:14px">' + (evs.slice(0, 8).map(function (e, i) { return evRow(e, i, { date: 1 }); }).join("") || '<p class="empty">Nothing listed this week yet. The pubs below are your best bet.</p>') + "</div></section>";
      h += '<section class="sec"><h2 class="c m">' + (w.all ? "Your best bets" : "Where to go") + " (" + pubs.length + ')</h2><div class="plist g2">' + (pubs.map(function (p, i) { var t = at[p.n]; return pubRow(p, i, w.k === "sunday" && p.sun ? (p.sun.t ? "Sundays " + p.sun.t + (p.sun.to ? " to " + p.sun.to : "") : "Sunday dinner") : t ? "On " + TN.toLowerCase() + ": " + t.t + (t.time ? ", " + t.time : "") : w.all && m.best.indexOf(p) >= 0 ? "Pool table and the match on" : ""); }).join("") || '<p class="empty">We haven\'t confirmed any yet. Know one? Tell us.</p>') + "</div></section>";
      app.innerHTML = h + nudge() + nl2();
    },
    pub: function () {
      var p = PUBS.filter(function (x) { return x.n === R.name; })[0], hd = document.querySelector(".ph .wrap"); if (!p || !hd) return;
      var up = ALL.filter(function (e) { return e.v.indexOf(p.n) === 0; }).slice(0, 8), good = WANT.filter(function (w) { return (w.all && w.all.every(function (x) { return p.f.indexOf(x) >= 0; })) || (!w.all && has(p, w.any)); });
      var chk = [p.checked, p.igchecked].filter(Boolean).sort().pop(), lead = hd.querySelector("p");
      document.querySelector(".ph").classList.add("pubph"); if (lead) lead.textContent = p.d || "A pub in Waterford City.";
      hd.insertAdjacentHTML("afterbegin", '<a class="back" href="/pubs">&larr;&nbsp; All pubs</a><p class="kick">' + where(p) + (p.featured ? ' <span class="vfy ftd">Featured</span>' : "") + (p.verified ? ' <span class="vfy" title="Details confirmed by the pub">Verified by the pub</span>' : "") + "</p>");
      hd.insertAdjacentHTML("beforeend", '<div class="btns">' + (p.book ? '<a class="btn wh" href="' + url(p.book) + '" target="_blank" rel="noopener">Book a table</a>' : "") + (p.menu ? '<a class="btn wh" href="' + url(p.menu) + '" target="_blank" rel="noopener">Menu</a>' : "") + (p.tel ? '<a class="btn lw" href="' + (p.demo ? "/advertise" : "tel:" + esc(String(p.tel).replace(/[^0-9+]/g, ""))) + '">Call</a>' : "") + dirLink(p.book || p.menu ? "btn lw" : "btn wh", p.n) + heart("p|" + p.n, p.n, 1) + '<button class="btn lw" type="button" data-st="' + esc(p.n + (p.a && p.a !== "Waterford City" ? ", " + p.a : "") + " in Waterford: see what's on") + '" data-sp="' + pubHref(p) + '">Share</button>' + (p.fb ? '<a class="btn lw" href="' + url(p.fb) + '" target="_blank" rel="noopener">Facebook</a>' : "") + '</div><div class="sign' + (p.img ? " hasph" : "") + '" id="sign">' + signArt(p) + "</div>");
      if (p.demo) document.body.classList.add("isdemo");
      /* Good to know: the basics as a labelled list. A line only appears when we know the answer; nothing is guessed. */
      var gtk = (function () {
        var used = {}, rows = [], has = function (x) { return p.f.indexOf(x) >= 0; };
        function fact(re) { for (var i = 0; i < p.facts.length; i++) if (!used[i] && re.test(p.facts[i])) { used[i] = 1; return p.facts[i]; } return ""; }
        function row(l, v) { if (v) rows.push("<div><dt>" + l + "</dt><dd>" + v + "</dd></div>"); }
        row("Area", p.ar && p.ar !== "Waterford City" && p.ar !== "City" ? '<a href="/areas#area-' + slug(p.ar) + '">' + esc(p.ar) + "</a>" : "");
        if (good.length) row("Best for", good.slice(0, 4).map(function (w) { return esc(w.l.toLowerCase()); }).join(", "));
        if (has("Live music") || has("Trad")) row("Live music", esc(fact(/live music|live band|trad|session|gigs?\b/i) || "Yes"));
        if (has("Food") || has("Sunday dinner")) row("Food", esc(fact(/food|lunch|dinner|carvery|kitchen|menu|pizza|breakfast/i) || "Yes"));
        if (p.sun) row("Sunday dinner", esc((p.sun.short || p.sun.w || "Yes") + (p.sun.t ? ", from " + p.sun.t : "") + (p.sun.to ? " until " + p.sun.to : "")));
        if (has("Sport on TV")) row("Sport on TV", esc(fact(/sport|match|premier|gaa|rugby|screen|racing|football/i) || "Yes"));
        var dr = ["Cocktails", "Craft beer"].filter(has); if (dr.length) row("Drinks", esc(dr.join(", ").replace(", C", ", c")));
        if (has("Outdoor seating")) row("Outdoors", esc(fact(/beer garden|rooftop|terrace|outdoor|outside|courtyard|smoking area|garden/i) || "Outdoor seating"));
        if (has("Late bar") || has("Nightclub")) row("Late night", esc(fact(/\blate\b|nightclub|club night/i) || (has("Nightclub") ? "Nightclub" : "Late bar")));
        if (has("DJ")) row("DJs", esc(fact(/\bdjs?\b/i) || "Yes"));
        if (has("Pool & games")) row("Games", esc(fact(/pool|darts|games|snooker|cards/i) || "Pool and games"));
        if (has("Karaoke")) row("Karaoke", esc(fact(/karaoke/i) || "Yes"));
        if (has("Quiz")) row("Quiz", esc(fact(/quiz/i) || "Yes"));
        if (p.hours) row("Open", esc(p.hours));
        if (up.length) row("Next up", esc(up[0].t) + ", " + esc(niceDate(up[0].s)) + (up[0].time ? " at " + esc(up[0].time) : ""));
        return { box: rows.length ? '<dl class="gtk">' + rows.join("") + "</dl>" : "", rest: p.facts.filter(function (f, i) { return !used[i]; }) };
      })();
      app.innerHTML = (p.demo ? '<section class="demo rv"><strong>Demo listing.</strong> The Example Arms is not a real pub. This is how your pub looks as a featured listing: your photos, your buttons, your gigs. <a href="/advertise">Get this for your pub, free until 28 February</a></section>' : "") + '<div class="cols"><section class="sec"><h2 class="c m">Coming up here</h2><div class="evs" style="margin-top:14px">' + (up.map(function (e, i) { return evRow(e, i, { date: 1, noVenue: 1 }); }).join("") || '<p class="empty">Nothing listed yet. Run this pub? Claim it below and add your gigs.</p>') + "</div></section>" +
        '<section class="sec"><h2 class="c m">Perfect for</h2><div class="goodfor c">' + (good.map(function (w) { return '<a href="/' + w.slug + '">' + esc(w.l) + "</a>"; }).join("") || '<span class="fine" style="font:500 1rem var(--body);text-transform:none">We\'re still gathering the details for this pub.</span>') + "</div>" +
        (p.f.length ? "<p>" + p.f.map(function (x) { return '<span class="tag">' + esc(x) + "</span>"; }).join("") + "</p>" : "") +
        '<h2 class="c m" style="font-size:2rem;margin-top:26px;padding-bottom:8px;border-bottom:4px solid var(--ink)">Good to know</h2>' + gtk.box +
        (gtk.rest.length ? '<ul class="facts">' + gtk.rest.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
        '<p class="fine">' + (p.verified ? "Details confirmed by the pub itself." : chk ? "Details checked on the pub's own page, " + esc(niceDate(chk)) + "." : p.lite ? "We only have the name of this pub so far. Run it? Claim it below and add your details." : "Details come from public guides and may be out of date. Run this pub? Claim it below.") + "</p>" +
        (p.gallery && p.gallery.length ? '<h2 class="c m" style="font-size:2rem;margin-top:26px;padding-bottom:8px;border-bottom:4px solid var(--ink)">Photos</h2><div class="gal">' + p.gallery.slice(0, 6).map(function (g) { return '<img src="' + url(g) + '" alt="' + esc(p.n) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'; }).join("") + "</div>" : "") +
        (p.img && p.imgc ? '<p class="fine">Photo: ' + (p.imgl ? '<a href="' + url(p.imgl) + '" target="_blank" rel="noopener">' + esc(p.imgc) + "</a>" : esc(p.imgc)) + "</p>" : "") +
        (LIVE ? '<iframe class="gmap" loading="lazy" title="Map showing ' + esc(p.n) + '" src="https://www.google.com/maps?q=' + encodeURIComponent(p.n + ", " + p.a + ", Waterford, Ireland") + '&output=embed"></iframe>' : "") + "</section></div>" +
        (p.demo ? "" : spot("taxi")) +
        '<section class="claim rv"><h2 class="c">Is this your pub?</h2><p>Claim it free. Tell us who you are and we\'ll contact you to confirm. Nothing changes on the listing until we\'ve checked with you.</p><button class="btn wh" type="button" data-act="claim">This is my pub</button>' +
        '<form data-f="claim" id="claimf" data-pub="' + esc(p.n) + '" hidden><input id="c-n" required placeholder="Your name" aria-label="Your name" autocomplete="name"><select id="c-r" required aria-label="Your role"><option value="">Your role at the pub</option><option>Owner</option><option>Manager</option><option>Staff</option><option>Promoter or band</option></select><input id="c-p" type="tel" required placeholder="Mobile number" aria-label="Mobile number" autocomplete="tel"><input id="c-e" type="email" required placeholder="Email" aria-label="Email" autocomplete="email"><input id="c-g" type="url" placeholder="The pub\'s Facebook page or website (optional)" aria-label="The pub\'s Facebook page or website"><input id="c-o" placeholder="Anything we should know? (optional)" aria-label="Note"><div><button class="btn wh" type="submit">Send for checking</button></div><div class="msg" id="c-msg" role="status"></div></form></section>' +
        (R.faq && R.faq.length ? '<section class="sec qa"><h2 class="c m">Quick answers</h2>' + R.faq.map(function (x) { return "<h3>" + esc(x[0]) + "</h3><p>" + esc(x[1]) + "</p>"; }).join("") + "</section>" : "") +
        '<section class="sec follow"><h2 class="c m">Tonight\'s gigs, every day at 5</h2><p>We post what\'s on in Waterford every evening, and a short video of tonight\'s line-up. Follow us so you never have to go looking. Or tap the heart at the top of this page to get an email when ' + esc(p.n) + ' adds a gig.</p><div class="social"><a href="https://www.instagram.com/waterfordpubs/" target="_blank" rel="noopener">Instagram</a><a href="https://www.facebook.com/profile.php?id=61597116749640" target="_blank" rel="noopener">Facebook</a></div></section>' + nl2();
      var sg = $("sign"); if (window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
        sg.addEventListener("pointermove", function (ev) { var r = sg.getBoundingClientRect(); sg.style.setProperty("--ry", (((ev.clientX - r.left) / r.width - .5) * 16).toFixed(1) + "deg"); sg.style.setProperty("--rx", (-((ev.clientY - r.top) / r.height - .5) * 12).toFixed(1) + "deg"); });
        sg.addEventListener("pointerleave", function () { sg.style.setProperty("--ry", "0deg"); sg.style.setProperty("--rx", "0deg"); });
      }
    },
    "theatre-royal": function () {
      var up = EV.filter(function (e) { return e.v.indexOf("Theatre Royal") === 0 && (e.e || e.s) >= today; }).sort(byDate);
      app.innerHTML = '<p class="fine" style="font-size:1.05rem;margin-top:22px;color:var(--ink)">The Mall, Waterford. Tickets come from the Theatre Royal box office: tap Tickets on any show, or go to <a href="https://theatreroyal.ie/" target="_blank" rel="noopener">theatreroyal.ie</a>.</p>' +
        '<section class="sec"><h2 class="c m">All shows (' + up.length + ')<small>Dates can change and shows sell out, so check before you travel.</small></h2><div class="evs g2" style="margin-top:14px">' +
        (up.map(function (e, i) { return evRow(e, i, { date: 1, noVenue: 1, range: e.e ? "Until " + niceDate(e.e) + (e.time ? ", " + e.time : "") : "" }); }).join("") || '<p class="empty">No shows listed right now.</p>') + "</div></section>" +
        '<section class="sec"><h2 class="c m">Make a night of it</h2><p class="fine" style="font-size:1.05rem;color:var(--ink)">The Theatre Royal is in the Viking Triangle, a short walk from plenty of pubs. <a href="/areas">See pubs by area</a>, find <a href="/pub-food">somewhere to eat first</a> or check <a href="/tonight">what else is on tonight</a>.</p></section>' + nl2();
    },
    "add-a-gig": function () { app.innerHTML = gigForm() + nl2(); },
    christmas: function () { app.innerHTML = gigForm() + nl2(); },
    advertise: function () {
      app.innerHTML = '<section class="offer rv"><h2 class="c">Launch offer: featured free until 28 February</h2><p>We are picking a small group of Waterford pubs and venues to feature first. Top of the guides, a weekly spotlight on our Instagram and Facebook, and we set your page up for you. No cost and no card until 28 February 2027, and no obligation after.</p><a class="btn" href="mailto:rory@waterfordpubs.ie?subject=Free%20featured%20listing">Email Rory to take a spot</a></section><section class="shots rv"><h2 class="c">What a featured page looks like</h2><p>Your own photos, a Book a table button, your menu, one-tap calling and confirmed opening hours. We build it for you.</p><div class="shotrow"><img src="/assets/featured-example-1.jpg" alt="Example featured pub page with Book a table, Menu and Call buttons and a main photo" loading="lazy" width="390" height="844"><img src="/assets/featured-example-2.jpg" alt="Example featured pub page showing opening hours and a photo gallery" loading="lazy" width="390" height="844"></div><p><a class="btn" href="/pub/the-example-arms">Open the live demo page</a></p><p class="fine">Example layout. Photos shown are placeholders for your own.</p><h2 class="c" style="margin-top:26px">Where your pub appears</h2><img class="where" src="/assets/where-you-appear.jpg" alt="The pubs list with the featured pub in first position, above all other pubs" loading="lazy" width="780" height="1000"></section><p class="fine" style="margin-top:22px">Every pub is listed free. Featured is free until 28 February, then &euro;29 a month.</p><div class="plans">' +
        '<div class="plan"><h3 class="c">Listed</h3><div class="price">Free</div><span class="who">Every pub, always</span><ul><li>Your own pub page</li><li>Gigs listed automatically</li><li>Claim it to add hours and photos</li></ul></div>' +
        '<div class="plan star"><h3 class="c">Featured pub</h3><div class="price">&euro;29 <small>a month</small></div><span class="who">Free until 28 Feb. Or &euro;290 for the year</span><ul><li>Shown first in the guides you fit</li><li>Photos, menu and booking button</li><li>Weekly spotlight on our Instagram and Facebook</li><li>Mention in the Thursday email</li><li>We set it all up for you</li></ul></div>' +
        '<div class="plan" id="spots"><h3 class="c">Local business spot</h3><div class="price">&euro;29 <small>a month</small></div><span class="who">One business per spot</span><ul><li><b>Getting home?</b> A tap-to-call box for one taxi firm, on tonight\'s list and every pub page</li><li><b>After the pub.</b> One late food or takeaway spot</li><li><b>Guide sponsor.</b> Your name on one guide, such as Watch the match</li><li><b>Thursday email.</b> Your name at the top of the weekly round-up</li></ul></div></div>' +
        '<p class="fine">One price for everything: &euro;29 a month, no contract, cancel any time. Paid spots are always labelled. To take one, <a href="mailto:rory@waterfordpubs.ie?subject=Advertising%20on%20WaterfordPubs.ie">email Rory</a>.</p>' +
        '<section class="two rv"><div><h3 class="c">Run a pub?</h3><p>Find your pub, open its page and tap "This is my pub". We check with you before anything changes.</p><a class="btn" href="/pubs">Find my pub</a></div><div><h3 class="c">Got a gig on?</h3><p>List it free. Most gigs are live within minutes.</p><a class="btn line" href="/add-a-gig">Add my gig</a></div></section>';
    }
  };
  function drawList() {
    var cnt = {}; ALL.forEach(function (e) { cnt[e.s] = (cnt[e.s] || 0) + 1; });
    var s = '<button type="button" class="wide" data-p="2w" aria-pressed="' + (pick === "2w") + '">All</button><button type="button" class="wide" data-p="we" aria-pressed="' + (pick === "we") + '">Weekend</button>';
    for (var i = 0; i < 14; i++) { var d = add(now, i), k = iso(d); s += '<button type="button" data-p="' + k + '" aria-pressed="' + (pick === k) + '" title="' + DL[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()] + '">' + (i === 0 ? "Today" : DW[d.getDay()]) + "<b>" + d.getDate() + "</b><em>" + (cnt[k] ? cnt[k] + " on" : "") + "</em></button>"; }
    $("strip").innerHTML = s + '<button type="button" class="wide" data-p="all" aria-pressed="' + (pick === "all") + '">Later</button>';
    var cats = ["Everything", "Free"]; ALL.forEach(function (e) { if (cats.indexOf(e.c) < 0) cats.push(e.c); });
    $("catbox").innerHTML = chips("cats", "Type of event", cats, cat);
    var w = weekend(), list = ALL.filter(function (e) {
      var inp = pick === "all" ? true : pick === "2w" ? e.s <= iso(add(now, 13)) : pick === "we" ? e.s >= w[0] && e.s <= w[1] : e.s === pick;
      if (q && (e.t + " " + e.v + " " + e.c + " " + (e.d || "")).toLowerCase().indexOf(q) < 0) return false;
      return inp && (cat === "Free" ? !!e.free : cat === "Everything" || e.c === cat);
    });
    $("list").innerHTML = list.map(function (e, i) { return evRow(e, i, { date: 1 }); }).join("") || '<p class="empty">Nothing listed for that yet. Try another day.</p>';
    $("count").textContent = list.length + " listed";
    $("runs").innerHTML = RUNS.length ? '<h2 class="h2 u" style="margin-top:22px"><span>Running all season</span></h2><div class="evs">' + RUNS.map(function (e, i) { var a = dt(e.s), b = dt(e.e); return evRow(e, i, { date: 1, range: a.getDate() + " " + MO[a.getMonth()] + " to " + b.getDate() + " " + MO[b.getMonth()] + (e.time ? ", " + e.time : "") }); }).join("") + "</div>" : "";
  }
  function drawPubs() {
    var ars = ["All"], fs = ["All"]; PUBS.forEach(function (p) { if (p.ar !== "City" && ars.indexOf(p.ar) < 0) ars.push(p.ar); p.f.forEach(function (x) { if (fs.indexOf(x) < 0) fs.push(x); }); });
    $("filters").innerHTML = '<p class="lab">Area</p>' + chips("areas", "Area", ars, area) + '<p class="lab">What it has</p>' + chips("feats", "Pub features", fs, feat);
    var pubs = PUBS.filter(function (p) { if (pq && (p.n + " " + p.a + " " + p.ar + " " + p.d + " " + p.f.join(" ")).toLowerCase().indexOf(pq) < 0) return false; return (area === "All" || p.ar === area) && (feat === "All" || p.f.indexOf(feat) >= 0); });
    var full = pubs.filter(function (p) { return !p.lite; }), lite = pubs.filter(function (p) { return p.lite; }); full.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
    var plain = area === "All" && feat === "All" && !pq, cut = showAll || !plain ? full : full.slice(0, 12), nfeat = PUBS.filter(function (p) { return p.featured; }).length;
    $("publist").innerHTML = (plain && nfeat < 1 ? '<article class="prow"><a class="sign hasph" href="/pub/the-example-arms" tabindex="-1" aria-hidden="true">' + signArt(DEMO, 1) + '</a><div><span class="tag pd">Featured &middot; example</span><br><a class="lnk" href="/pub/the-example-arms">Your pub here</a><span class="v">Be the first pub people see, with photos, your menu and a booking button. Tap to see a demo page.</span></div><span></span></article>' : "") +
      (cut.map(function (p, i) { return pubRow(p, i); }).join("") || (lite.length ? "" : '<p class="empty">No pubs match that. Try a different word.</p>'));
    $("litelist").innerHTML = lite.map(function (p) { return '<li><a href="' + pubHref(p) + '">' + esc(p.n) + "<small>" + esc(p.f.length ? p.f.join(" · ") : (p.ar === "City" ? "Waterford City" : p.ar)) + "</small></a></li>"; }).join("");
    $("litesec").hidden = !lite.length; $("pcount").textContent = pubs.length + " pubs";
    $("showall").hidden = full.length <= cut.length; $("showall").textContent = "Show all " + full.length + " pubs";
  }

  /* ---------- sheets ---------- */
  var sh = $("sheet");
  function openReport() { sheet("Spot a mistake?", "Wrong time, cancelled gig, something that shouldn\'t be here? Tell us and we\'ll fix it.", '<form class="form" data-f="report"><label>What\'s wrong<textarea id="r-t" required minlength="8" maxlength="400" rows="4" placeholder="Which listing, and what should it say?"></textarea></label><label>Your email (optional, if you\'d like a reply)<input id="r-e" type="email" autocomplete="email"></label><input class="hp" id="r-x" tabindex="-1" autocomplete="off" aria-hidden="true"><div><button class="btn" type="submit">Send</button></div><div class="msg" role="status"></div></form>'); }
  function sheet(title, sub, body) { sh.innerHTML = '<div class="sh-h"><h2 class="c" id="sh-name">' + title + "</h2><p>" + sub + '</p><button class="close" type="button" data-act="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="sh-b">' + body + "</div>"; if (sh.showModal) { if (!sh.open) sh.showModal(); } else sh.setAttribute("open", ""); sh.scrollTop = 0; }
  function openSaved() {
    var ps = PUBS.filter(function (p) { return isSaved("p|" + p.n); }), es = ALL.filter(function (e) { return isSaved(eid(e)); });
    sheet("Your saved list", "Kept on this phone, just for you.",
      (!ps.length && !es.length ? '<p class="fine" style="font-size:1rem">Nothing saved yet. Tap the heart on any pub or gig and it lands here.</p>' : "") +
      (es.length ? '<h3>Gigs and events</h3><div class="evs">' + es.map(function (e, i) { return evRow(e, i, { date: 1 }); }).join("") + "</div>" : "") +
      (ps.length ? '<h3>Pubs</h3><div class="plist">' + ps.map(function (p, i) { return pubRow(p, i, "", 1); }).join("") + "</div>" : "") +
      (ps.length ? '<form class="form" data-f="alerts" id="alertf"><h3 style="color:var(--ink);font-size:1.3rem;margin:14px 0 0">Never miss a gig at your pubs</h3><p class="fine" style="margin:0">We\'ll email you when ' + (ps.length === 1 ? esc(ps[0].n) + " announces" : "any of your " + ps.length + " saved pubs announce") + ' something new. No other emails unless you ask.</p>' + (lsGet("wp_alert_email") ? '<p class="fine" style="margin:0;color:var(--ink)">Alerts are on for ' + esc(lsGet("wp_alert_email")) + '. Your list updates by itself when you save or remove a pub.</p>' : '') + '<input id="a-e" type="email" required placeholder="you@example.com" aria-label="Email address" autocomplete="email" value="' + esc(lsGet("wp_alert_email") || "") + '"><label class="chk"><input id="a-n" type="checkbox"> Also send me the Thursday round-up</label><div><button class="btn" type="submit">Email me about these pubs</button></div><div class="msg" id="a-msg" role="status"></div></form>' : '<p class="fine">Save a pub and you can get an email whenever it announces a gig.</p>'));
  }
  function openSearch() { sheet("Search", "A pub, a band or a street.", '<form class="form" id="sf" role="search"><input id="q" type="search" placeholder="Search a pub, band or street" aria-label="Search" autocomplete="off"><div><button class="btn" type="submit">Search</button></div></form>'); $("q").focus(); }
  function planNight() {
    var tn = ALL.filter(function (e) { return e.s === sel && ["Live music", "Trad", "DJ", "Comedy", "Quiz"].indexOf(e.c) >= 0; }), eat = PUBS.filter(function (p) { return p.f.indexOf("Food") >= 0 && !p.lite; }), late = PUBS.filter(function (p) { return p.f.indexOf("Late bar") >= 0 || p.f.indexOf("Nightclub") >= 0; });
    function r(a) { return a[Math.floor(Math.random() * a.length)]; }
    var e = r(eat), ev = tn.length ? r(tn) : null, mu = ev ? null : r(PUBS.filter(function (p) { return p.f.indexOf("Live music") >= 0; })), l = r(late.filter(function (p) { return !e || p.n !== e.n; })), stops = [];
    if (e) stops.push(["7pm", "Start with a bite", e.n, e.a + ". " + e.d, e.n]);
    if (ev) stops.push([ev.time || "9pm", "Then catch this", ev.t, "At " + ev.v + ".", ev.v]); else if (mu) stops.push(["9pm", "Then some music", mu.n, mu.a + ". " + mu.d, mu.n]);
    if (l) stops.push(["Late", "Finish up here", l.n, l.a + ". " + l.d, l.n]);
    sheet("Your night, sorted", esc(DL[dt(sel).getDay()]) + " in Waterford", stops.map(function (s) { var p = pubFor(s[4]); return '<div class="stop"><div class="t">' + esc(s[0]) + '</div><div><span class="v" style="margin:0">' + esc(s[1]) + "</span>" + (p ? '<a class="lnk" href="' + pubHref(p) + '">' + esc(s[2]) + "</a>" : '<span class="lnk">' + esc(s[2]) + "</span>") + '<span class="v">' + esc(s[3]) + '</span><div class="acts">' + dirLink("act", s[4]) + '</div></div></div>'; }).join("") + '<div class="btns"><button class="btn" type="button" data-act="plan">Try another</button></div><p class="fine">Times are a suggestion. Check the venue before you head out.</p>');
  }
  var FWHO = [["solo", "Just me", "A stool at the bar"], ["two", "Two of us", "Date night or a catch-up"], ["few", "A few friends", "Three to six of us"], ["big", "A big group", "Seven or more"]];
  var FTAGS = { solo: ["Historic", "Open fire", "Trad", "Craft beer", "Sport on TV"], two: ["Food", "Cocktails", "Historic", "Open fire", "Live music"], few: ["Live music", "Sport on TV", "Pool & games", "Outdoor seating", "Food", "Quiz"], big: ["Late bar", "Nightclub", "Food", "Live music", "Sport on TV", "Outdoor seating"] };
  var F = { step: 1, who: null, moods: [], day: null };
  function findPubs() {
    var onDay = {}; ALL.forEach(function (e) { if (e.s !== F.day) return; var p = pubFor(e.v); if (p) (onDay[p.n] = onDay[p.n] || []).push(e); });
    return PUBS.map(function (p) {
      var sc = 0, ev = null, tags = [], hit = 0;
      F.moods.forEach(function (w) { if (!has(p, w.any)) return; hit++; sc += 3; if (w.all && w.all.every(function (x) { return p.f.indexOf(x) >= 0; })) sc += 2; (w.all || []).concat(w.any).forEach(function (t) { if (p.f.indexOf(t) >= 0 && tags.indexOf(t) < 0) tags.push(t); }); var e = (onDay[p.n] || []).filter(function (x) { return w.cats && w.cats.indexOf(x.c) >= 0; })[0]; if (e) { sc += 4; ev = ev || e; } });
      if (!hit) return null; if (hit > 1 && hit === F.moods.length) sc += 3; if (!ev && onDay[p.n]) { ev = onDay[p.n][0]; sc += 1; }
      var wt = FTAGS[F.who].filter(function (t) { return p.f.indexOf(t) >= 0; }); sc += Math.min(wt.length, 3); wt.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); if (p.lite) sc -= 1; if (p.featured) sc += 1;
      return { p: p, sc: sc, ev: ev, tags: tags.slice(0, 4) };
    }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc || (a.p.n < b.p.n ? -1 : 1); }).slice(0, 5);
  }
  function finder(reset) {
    if (reset !== false) F = { step: 1, who: null, moods: [], day: sel };
    var bar = '<div class="fsteps">' + [1, 2, 3].map(function (i) { return "<i" + (i <= Math.min(F.step, 3) ? ' class="on"' : "") + "></i>"; }).join("") + "</div>", b = "", i;
    if (F.step === 1) b = bar + "<h3>Step 1 of 3</h3><b>Who's going?</b>" + '<div class="fopts">' + FWHO.map(function (o) { return '<button class="fopt" type="button" data-w="' + o[0] + '" aria-pressed="' + (F.who === o[0]) + '">' + o[1] + "<small>" + o[2] + "</small></button>"; }).join("") + "</div>";
    else if (F.step === 2) b = bar + '<h3>Step 2 of 3</h3><b>What are you after?</b> <span class="fine">Pick one or two.</span><div class="fopts">' + WANT.map(function (w, i) { return '<button class="fopt" type="button" data-m="' + i + '" aria-pressed="' + (F.moods.indexOf(w) >= 0) + '">' + esc(w.l) + "<small>" + esc(w.s) + "</small></button>"; }).join("") + '</div><div class="btns"><button class="btn line" type="button" data-fs="back">Back</button><button class="btn" type="button" data-fs="next"' + (F.moods.length ? "" : " disabled") + ">Next</button></div>";
    else if (F.step === 3) { b = bar + '<h3>Step 3 of 3</h3><b>When?</b><div class="fopts">'; for (i = 0; i < 6; i++) { var d = add(now, i), k = iso(d); b += '<button class="fopt" type="button" data-fd="' + k + '" aria-pressed="false">' + (i === 0 ? TN : i === 1 ? "Tomorrow" : DL[d.getDay()]) + "<small>" + d.getDate() + " " + MO[d.getMonth()] + "</small></button>"; } b += '</div><div class="btns"><button class="btn line" type="button" data-fs="back">Back</button></div>'; }
    else {
      var res = findPubs(), dd = dt(F.day), who = FWHO.filter(function (o) { return o[0] === F.who; })[0][1].toLowerCase(), fx = F.moods.some(function (w) { return w.fx; }) ? FX.filter(function (f) { return f.s === F.day; }) : [];
      b = "<h3>Your shortlist</h3><p>" + esc(F.moods.map(function (w, i) { return i ? w.l.charAt(0).toLowerCase() + w.l.slice(1) : w.l; }).join(" and ")) + " for " + esc(who) + ", " + esc(F.day === today ? TN.toLowerCase() : F.day === tomorrow ? "tomorrow" : DL[dd.getDay()] + " " + dd.getDate() + " " + MO[dd.getMonth()]) + "</p>" +
        (fx.length ? '<p class="fine">Matches on that day: ' + fx.map(function (f) { return esc(f.t) + (f.time ? " (" + esc(f.time) + ")" : ""); }).join(", ") + "</p>" : "") +
        (res.length ? '<div class="plist">' + res.map(function (r, i) { return pubRow(r.p, i, r.ev ? "On: " + r.ev.t + (r.ev.time ? ", " + r.ev.time : "") : "", 1); }).join("") + "</div>" : '<p class="fine">Nothing matches that mix yet. Try a different combination.</p>') +
        '<div class="btns"><button class="btn" type="button" data-fs="again">Start again</button><button class="btn line" type="button" data-fs="plan">Plan a full night</button></div><p class="fine">Ranked on what each pub offers and what is listed for that day. Check with the venue before you head out.</p>';
    }
    sheet("Find my pub", "Three quick questions", b);
  }

  /* ---------- forms: same endpoint, same four types, same field names ---------- */
  var SF = null, CONF = "Nearly there. We've emailed you a link: tap it to confirm. (Check your spam folder if you don't see it.)";
  /* The bot check (Cloudflare Turnstile) only loads when someone sends a form, and only shows itself if it has doubts. */
  function tsToken(form) { return new Promise(function (res) { if (!window.__TS) return res("");
    function run() { var box = document.createElement("div"), done = false, id; box.className = "tsbox"; (form || document.body).appendChild(box);
      function fin(v) { if (done) return; done = true; try { window.turnstile.remove(id); } catch (e) { } box.remove(); res(typeof v === "string" ? v : ""); }
      try { id = window.turnstile.render(box, { sitekey: window.__TS, appearance: "interaction-only", callback: fin, "error-callback": function () { fin(""); } }); } catch (e) { fin(""); }
      setTimeout(fin, 60000); }
    if (window.turnstile) return run();
    var sc = document.createElement("script"); sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.onload = run; sc.onerror = function () { res(""); }; document.head.appendChild(sc); }); }
  function me() { try { return JSON.parse(lsGet("wp_me") || "null") || {}; } catch (e) { return {}; } }
  /* A device that has confirmed an email address before holds a private key for it, so it is not asked to confirm again. */
  function said(d, first) { return d.done ? d.title + ". " + d.text : d.again ? "We emailed you a link earlier today. Open that email and tap the link again to confirm this one too." : first; }
  function send(body) { var f = SF, m = me(); if (body.email && m.k && String(m.e).toLowerCase() === String(body.email).toLowerCase()) body.key = m.k; return tsToken(f).then(function (ts) { body.ts = ts; return fetch("/api/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  document.addEventListener("submit", function (ev) {
    var f = ev.target, k = f.dataset.f, msg = f.querySelector(".msg");
    if (f.id === "sf") { ev.preventDefault(); var s = $("q").value.trim().toLowerCase(); if (!s) return; var hasEv = ALL.some(function (x) { return (x.t + " " + x.v + " " + x.c + " " + (x.d || "")).toLowerCase().indexOf(s) >= 0; }); location.href = (hasEv ? "/whats-on" : "/pubs") + "?q=" + encodeURIComponent(s); return; }
    if (!k) return; ev.preventDefault(); SF = f;
    function fail(live, prev) { return function () { msg.textContent = LIVE ? live : prev; }; }
    if (k === "newsletter") send({ type: "newsletter", email: f.querySelector("input[type=email]").value.trim() }).then(function (d) { msg.textContent = said(d, CONF); f.reset(); }).catch(fail("Sorry, that didn't save. Please try again.", "Preview only, nothing was saved. Sign-ups work on the live site."));
    if (k === "alerts") { var ps = PUBS.filter(function (p) { return isSaved("p|" + p.n); }), em = $("a-e").value.trim(); send({ type: "alerts", email: em, pubs: ps.map(function (p) { return p.n; }), newsletter: $("a-n").checked }).then(function (d) { if (d.done) { lsSet("wp_alert_email", em); lsSet("wp_alert_pending", null); } msg.textContent = said(d, "Nearly there. We've emailed you a link: tap it on this phone to switch your alerts on."); }).catch(fail("Sorry, that didn't save. Please try again.", "Preview only, nothing was saved. Alerts switch on when the site is live.")); }
    if (k === "gig") {
      var g = { t: $("g-t").value.trim(), v: $("g-v").value, s: $("g-d").value, time: $("g-h").value, c: "Live music", src: $("g-l").value }; if (!g.t || !g.s) return;
      send({ type: "gig", hp: $("g-x").value, email: $("g-e").value.trim(), gig: g }).then(function (d) { msg.textContent = d.dup ? "Good news: that one is already listed." : said(d, CONF + " Most gigs are live within minutes of that."); f.reset(); }).catch(fail("Sorry, that didn't save. Please try again.", "Preview only, nothing was saved. On the live site it saves for everyone."));
    }
    if (k === "report") send({ type: "report", hp: $("r-x").value, text: $("r-t").value, email: $("r-e").value.trim(), page: location.pathname }).then(function () { msg.textContent = "Thanks. We'll look into it."; f.reset(); }).catch(fail("Sorry, that didn't send. Please try again.", "Preview only, nothing was sent."));
    if (k === "claim") send({ type: "claim", pub: f.dataset.pub, name: $("c-n").value, role: $("c-r").value, email: $("c-e").value, phone: $("c-p").value, page: $("c-g").value, note: $("c-o").value }).then(function (d) { msg.textContent = said(d, CONF + " Then we'll be in touch before anything changes on the listing."); f.querySelector("button").disabled = true; }).catch(fail("Sorry, that didn't send. Please try again.", "Preview only, nothing was sent. Claims work on the live site."));
  });

  /* ---------- one click handler for everything ---------- */
  document.addEventListener("click", function (ev) {
    var t = ev.target, b;
    if (!t.closest) return;
    if ((b = t.closest("[data-h]"))) { ev.preventDefault(); toggle(b.dataset.h); var on = isSaved(b.dataset.h); all('[data-h="' + b.dataset.h.replace(/"/g, '\\"') + '"]').forEach(function (x) { x.setAttribute("aria-pressed", on); var sp = x.querySelector("span"); if (sp) sp.textContent = on ? "Saved" : "Save"; }); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); return; }
    if ((b = t.closest("[data-dir]")) && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) { ev.preventDefault(); openDir(b.dataset.dir); return; }
    if ((b = t.closest("[data-st]"))) { share(b.dataset.st, b.dataset.sp); return; }
    if ((b = t.closest("[data-act]"))) { var a = b.dataset.act; if (a === "theme") { var de = document.documentElement, cur = de.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"), nx = cur === "light" ? "dark" : "light"; de.setAttribute("data-theme", nx); lsSet("wp_theme", nx); b.setAttribute("aria-label", nx === "light" ? "Switch to dark mode" : "Switch to light mode"); } if (a === "saved") openSaved(); if (a === "search") openSearch(); if (a === "report") openReport(); if (a === "find") finder(); if (a === "plan") planNight(); if (a === "close") sh.close(); if (a === "showall") { showAll = true; drawPubs(); } if (a === "claim") { $("claimf").hidden = false; b.hidden = true; $("c-n").focus(); } return; }
    if ((b = t.closest("#days [data-d]"))) { sel = b.dataset.d; app.classList.remove("anim"); drawDay(PAGE === "home"); return; }
    if ((b = t.closest("#strip [data-p]"))) { pick = b.dataset.p; drawList(); return; }
    if ((b = t.closest("[data-c]"))) { var box = b.parentNode.id; if (box === "cats") { cat = b.dataset.c; drawList(); } else { if (box === "areas") area = b.dataset.c; else feat = b.dataset.c; showAll = true; drawPubs(); } return; }
    if ((b = t.closest("[data-w]"))) { F.who = b.dataset.w; F.step = 2; finder(false); return; }
    if ((b = t.closest("[data-m]"))) { var w = WANT[+b.dataset.m], i = F.moods.indexOf(w); if (i >= 0) F.moods.splice(i, 1); else { if (F.moods.length >= 2) F.moods.shift(); F.moods.push(w); } finder(false); return; }
    if ((b = t.closest("[data-fd]"))) { F.day = b.dataset.fd; F.step = 4; finder(false); return; }
    if ((b = t.closest("[data-fs]"))) { var s = b.dataset.fs; if (s === "back") { F.step--; finder(false); } if (s === "next" && F.moods.length) { F.step = 3; finder(false); } if (s === "again") finder(); if (s === "plan") { sel = F.day; planNight(); } return; }
    if (t === sh) { sh.close(); return; }
    /* Opening a pub: let its name travel to the pub page's heading. */
    if ((b = t.closest('a.lnk[href^="/pub/"]'))) b.style.viewTransitionName = "pubname";
  });
  $("totop").onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); };
  window.addEventListener("scroll", function () { $("totop").classList.toggle("on", window.scrollY > 500); }, { passive: true });
  /* The pint leans towards the pointer on a PC. */
  var hero = document.querySelector(".hero");
  if (hero && PAGE === "home" && window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) hero.addEventListener("pointermove", function (ev) { var p = hero.querySelector(".pint"); if (!p) return; var r = hero.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5; p.style.animation = "none"; p.style.transition = "transform .2s ease-out"; p.style.transform = "rotateY(" + (x * 50).toFixed(1) + "deg) rotateX(" + (-y * 24).toFixed(1) + "deg) rotate(" + (x * 8).toFixed(1) + "deg)"; });

  /* ---------- start ---------- */
  (function () {
    var path = location.pathname.replace(/\/$/, "") || "/";
    all(".top a, .tabs a").forEach(function (a) { if (a.getAttribute("href") === path || (path === "/" && a.getAttribute("href") === "/tonight" && a.closest(".top"))) a.setAttribute("aria-current", "page"); });
    var m = /[?&]q=([^&]*)/.exec(location.search); if (m) { try { window.__Q = decodeURIComponent(m[1].replace(/\+/g, " ")).slice(0, 60); } catch (e) { } }
    var d = new Date(), mo = d.getMonth(), n = d.getDate(), x = $("xmas"); if (x && ((mo === 10 && n >= 15) || mo === 11 || (mo === 0 && n <= 1))) x.hidden = false;
    savedCount();
    /* Our own visit count (see functions/api/hit.js): totals only, no cookies, nothing personal. */
    try { if (/^(www\.)?waterfordpubs\.ie$/.test(location.hostname) && navigator.sendBeacon) { var nv = !sessionStorage.getItem("wp_s"); sessionStorage.setItem("wp_s", "1"); var um = /[?&]utm_source=([^&]*)/.exec(location.search); navigator.sendBeacon("/api/hit", JSON.stringify({ p: location.pathname, r: nv ? document.referrer : "", n: nv ? 1 : 0, u: um ? um[1] : "" })); } } catch (e) { }
  })();
  function byDate(a, b) { return a.s < b.s ? -1 : a.s > b.s ? 1 : (startMin(a.time) == null ? 9999 : startMin(a.time)) - (startMin(b.time) == null ? 9999 : startMin(b.time)); }
  function get(f) { return fetch(f).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  Promise.all([get("/data/events.json"), get("/data/pubs.json"), get("/data/sport.json"), get("/data/user-events.json").catch(function () { return { events: [] }; })]).then(function (r) {
    EV = r[0].events.concat(r[3].events || []);
    ALL = EV.filter(function (e) { return !e.e && e.s >= today; });
    for (var i = 0; i < 14; i++) (function (d) { r[0].weekly.forEach(function (w) { if (w.wd === d.getDay()) ALL.push({ t: w.t, v: w.v, s: iso(d), time: w.time, c: w.c, d: w.d, src: w.src, weekly: 1 }); }); })(add(now, i));
    ALL.sort(byDate);
    RUNS = EV.filter(function (e) { return e.e && e.e >= today; });
    PUBS = r[1].pubs; if (R && R.demo) { PUBS = PUBS.concat([DEMO]); [["Trad session", 0, "9:30pm", "Trad"], ["The Suir Sound, live band", 1, "10pm", "Live music"], ["Big match on the big screen", 2, "5:30pm", "Sport"], ["Table quiz", 4, "8:30pm", "Quiz"], ["Sunday acoustic session", 6, "6pm", "Live music"]].forEach(function (x) { ALL.push({ t: x[0], v: DEMO.n, s: iso(add(now, x[1])), time: x[2], c: x[3], src: "/advertise" }); }); ALL.sort(function (a, b) { return a.s < b.s ? -1 : a.s > b.s ? 1 : 0; }); }
    FX = r[2].fixtures.filter(function (f) { return f.s >= today; }); BLUES = r[2].blues || {};
    var up = [r[0].updated, r[1].updated].filter(Boolean).sort().pop(); if (up) { if ($("fresh")) $("fresh").textContent = "Listings checked " + niceDate(up); $("freshf").textContent = "Listings last checked " + niceDate(up) + "."; }
    if (window.__Q) { if (PAGE === "pubs") pq = window.__Q.toLowerCase(); else { q = window.__Q.toLowerCase(); pick = "all"; } }
    app.classList.add("anim"); document.body.classList.add("ready");
    (VIEW[PAGE] || VIEW.home)();
    var body = $("ssrb"); if (body && PAGE !== "christmas") body.hidden = true;
    /* Reveal on scroll */
    if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" }); all(".rv").forEach(function (el) { io.observe(el); }); } else all(".rv").forEach(function (el) { el.classList.add("in"); });
    if (location.hash.length > 1) { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
    if (lsGet("wp_alert_pending")) setTimeout(alertSync, 3000); /* finish an alert-list update that didn't get through last time */
    /* Add to home screen */
    var box = $("a2hs"); if (box && !(window.matchMedia("(display-mode: standalone)").matches || navigator.standalone)) {
      var btn = $("a2hs-b"), hd = $("a2hs-h"), tx = $("a2hs-t"), dp = window.__A2HS || null, ua = navigator.userAgent;
      var ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /android/i.test(ua), mob = ios || android || /mobi/i.test(ua);
      var shareIc = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Share" style="vertical-align:-2px"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8"/></svg>';
      function oneTap() { box.hidden = false; btn.hidden = false;
        if (mob) { hd.textContent = "Save WaterfordPubs to your phone"; tx.textContent = "Tap Add and it goes on your home screen, so tonight's list is one tap away."; btn.textContent = "Add"; }
        else { hd.textContent = "Keep WaterfordPubs one click away"; tx.textContent = "Install it on this computer and it opens in its own window, like an app."; btn.textContent = "Install"; } }
      var menuIc = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-label="menu" style="vertical-align:-2px"><path d="M4 7h16M4 12h12M4 17h9"/></svg>';
      if (ios) { box.hidden = false; tx.innerHTML = "In Safari, tap the " + menuIc + " button beside the web address, then <b style=\"display:inline\">Share</b> " + shareIc + ", then <b style=\"display:inline\">Add to Home Screen</b> (tap <b style=\"display:inline\">More</b> if you don't see it). On older iPhones, tap " + shareIc + " at the bottom of the screen first. Tonight's list is then one tap away."; }
      else if (android) { box.hidden = false; tx.innerHTML = "Tap the <b style=\"display:inline\">&#8942;</b> menu at the top right of your browser, then <b style=\"display:inline\">Add to Home screen</b>. Tonight's list is then one tap away."; }
      else if (!mob) { box.hidden = false; hd.textContent = "Keep WaterfordPubs one click away"; tx.innerHTML = "Bookmark this page: press <b style=\"display:inline\">" + (/Mac/.test(navigator.platform || ua) ? "Cmd + D" : "Ctrl + D") + "</b> on your keyboard."; }
      if (dp) oneTap();
      window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; oneTap(); });
      btn.onclick = function () { if (dp) { dp.prompt(); dp = null; box.hidden = true; } };
    }
    var ld = document.createElement("script"); ld.type = "application/ld+json";
    ld.textContent = JSON.stringify(EV.filter(function (e) { return (e.e || e.s) >= today; }).slice(0, 40).map(function (e) { return { "@context": "https://schema.org", "@type": "Event", name: e.t, startDate: e.s, endDate: e.e || e.s, eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", location: { "@type": "Place", name: e.v, address: { "@type": "PostalAddress", addressLocality: "Waterford", addressCountry: "IE" } }, url: /^https?:/.test(e.src || "") ? e.src : undefined }; }));
    document.head.appendChild(ld);
  }).catch(function () { app.innerHTML = '<p class="empty" style="margin-top:22px">Listings could not load. Please refresh.</p>'; });
})();
