/* Shared data + behaviour for the three design samples. Samples only: not part of the live site. */
(function () {
  var DW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], DL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    ML = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var qs = new URLSearchParams(location.search);
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { } return null; }
  if (qs.get("now")) ss("wp_now", qs.get("now") === "off" ? null : qs.get("now"));
  if (qs.get("theme")) ss("wp_theme", qs.get("theme"));
  var REAL = new Date(), fake = ss("wp_now");
  if (fake && /^\d{1,2}:\d{2}$/.test(fake)) { REAL.setHours(+fake.split(":")[0], +fake.split(":")[1], 0, 0); }
  var th = ss("wp_theme"); if (th === "light" || th === "dark") document.documentElement.setAttribute("data-theme", th);

  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dt(s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  function add(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(n) { return String(n).toLowerCase().replace(/&/g, " and ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = seed || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  var now = new Date(REAL.getTime() - 5 * 3600e3), today = iso(now);
  var DAY = REAL.getHours() >= 5 && REAL.getHours() < 17;

  var MOODS = [
    { k: "music", slug: "live-music", l: "Live music", s: "Bands, singers and a bit of a buzz", any: ["Live music", "Trad"] },
    { k: "sport", slug: "watch-the-match", l: "Watch the match", s: "Big screens and a proper atmosphere", any: ["Sport on TV"] },
    { k: "food", slug: "pub-food", l: "Good food", s: "From pub grub to a proper dinner", any: ["Food"] },
    { k: "pool", slug: "pool-tables", l: "Pool and a match", s: "A few frames with the game on", any: ["Pool & games"] },
    { k: "trad", slug: "trad-sessions", l: "Trad session", s: "Fiddles, pints and a sing-song", any: ["Trad"] },
    { k: "quiz", slug: "pub-quiz", l: "Quiz or karaoke", s: "Something to get stuck into", any: ["Quiz", "Karaoke"] },
    { k: "late", slug: "late-bars", l: "A late one", s: "Late bars, DJs and dancing", any: ["Late bar", "Nightclub"] },
    { k: "quiet", slug: "quiet-pint", l: "A quiet pint", s: "Snugs, open fires, old-school bars", any: ["Historic", "Open fire"] }
  ];

  function startMin(t) { if (!t) return null; if (/^late/i.test(t)) return 23 * 60; var m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(t); if (!m) return null; var h = +m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0); return h * 60 + (+m[2] || 0); }
  function status(e) {
    if (e.s !== today || e.e) return null; var st = startMin(e.time); if (st == null) return null;
    var cur = REAL.getHours() * 60 + REAL.getMinutes(); if (REAL.getHours() < 5) cur += 1440; if (st < 300) st += 1440;
    var d = st - cur; if (d <= 0 && d > -150) return { k: "now", t: "On now" }; if (d > 0 && d <= 90) return { k: "soon", t: "Starts in " + d + " min" }; return null;
  }
  function splitTime(t) { var m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i.exec(t || ""); return m ? { n: m[1] + (m[2] ? ":" + m[2] : ""), u: m[3].toLowerCase() } : { n: t || "TBC", u: "" }; }

  var S = { pubs: [], all: [], runs: [], fx: [], blues: {}, updated: "" };
  function get(f) { return fetch(f).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function load() {
    return Promise.all([get("/data/events.json"), get("/data/pubs.json"), get("/data/sport.json"), get("/data/user-events.json").catch(function () { return { events: [] }; })]).then(function (r) {
      var E = r[0].events.concat(r[3].events || []);
      S.all = E.filter(function (e) { return !e.e && e.s >= today; });
      for (var i = 0; i < 14; i++) (function (d) { r[0].weekly.forEach(function (w) { if (w.wd === d.getDay()) S.all.push({ t: w.t, v: w.v, s: iso(d), time: w.time, c: w.c, d: w.d, src: w.src, weekly: 1 }); }); })(add(now, i));
      S.all.sort(function (a, b) { return a.s < b.s ? -1 : a.s > b.s ? 1 : (startMin(a.time) == null ? 9999 : startMin(a.time)) - (startMin(b.time) == null ? 9999 : startMin(b.time)); });
      S.runs = E.filter(function (e) { return e.e && e.e >= today; });
      S.pubs = r[1].pubs; S.fx = r[2].fixtures.filter(function (f) { return f.s >= today; }); S.blues = r[2].blues || {};
      S.updated = [r[0].updated, r[1].updated].filter(Boolean).sort().pop() || "";
      return S;
    });
  }
  function on(day) { return S.all.filter(function (e) { return e.s === day; }); }
  function pubFor(v) { return S.pubs.filter(function (p) { return v.indexOf(p.n) === 0; })[0]; }
  function pubBySlug(s) { return S.pubs.filter(function (p) { return slug(p.n) === s; })[0]; }
  function eventsAt(p) { return S.all.filter(function (e) { return e.v.indexOf(p.n) === 0; }); }
  function moodCount(m) { return S.pubs.filter(function (p) { return m.any.some(function (x) { return p.f.indexOf(x) >= 0; }); }).length; }
  function goodFor(p) { return MOODS.filter(function (m) { return m.any.some(function (x) { return p.f.indexOf(x) >= 0; }); }); }
  function dayName(s, long) { if (s === today) return DAY ? "Today" : "Tonight"; if (s === iso(add(now, 1))) return "Tomorrow"; var d = dt(s); return long ? DL[d.getDay()] : DW[d.getDay()] + " " + d.getDate(); }
  function longDate(s) { var d = dt(s); return DL[d.getDay()] + " " + d.getDate() + " " + ML[d.getMonth()]; }
  function shortDate(s) { var d = dt(s); return DW[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()]; }
  function fresh() { if (!S.updated) return ""; return "Listings checked " + (S.updated === iso(new Date()) ? "today" : S.updated === iso(add(new Date(), -1)) ? "yesterday" : shortDate(S.updated)); }
  function weekendDays() { var wd = now.getDay(), onw = wd === 5 || wd === 6 || wd === 0, st = onw ? now : add(now, 5 - wd), out = [], n = wd === 0 ? 1 : onw ? 8 - wd : 3; for (var i = 0; i < n; i++) out.push(iso(add(st, i))); return out; }
  function maps(n) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(n + ", Waterford, Ireland"); }
  function pubHref(p) { return "pub.html?p=" + slug(p.n); }
  function evHref(e) { var p = pubFor(e.v); return p ? pubHref(p) : (/^https?:/.test(e.src || "") ? e.src : "#"); }
  function clockText() { return String(REAL.getHours()).padStart(2, "0") + ":" + String(REAL.getMinutes()).padStart(2, "0"); }

  /* Saved pubs and gigs: same storage the live site uses. */
  var SAVED = []; try { SAVED = JSON.parse(localStorage.getItem("wp_saved") || "[]"); } catch (e) { }
  function isSaved(id) { return SAVED.indexOf(id) >= 0; }
  function toggle(id) { var i = SAVED.indexOf(id); if (i >= 0) SAVED.splice(i, 1); else SAVED.push(id); try { localStorage.setItem("wp_saved", JSON.stringify(SAVED)); } catch (e) { } count(); }
  function count() { Array.prototype.forEach.call(document.querySelectorAll("[data-savedcount]"), function (el) { el.textContent = SAVED.length ? SAVED.length : ""; }); }
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z"/></svg>';
  function heart(id, label) { return '<button class="heart" type="button" data-h="' + esc(id) + '" aria-pressed="' + isSaved(id) + '" aria-label="Save ' + esc(label) + '">' + HEART + "</button>"; }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-h]"); if (b) { ev.preventDefault(); ev.stopPropagation(); toggle(b.dataset.h); b.setAttribute("aria-pressed", isSaved(b.dataset.h)); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); return; }
    var f = ev.target.closest && ev.target.closest("[data-sample]"); if (f) { ev.preventDefault(); alert("Sample only. In the finished site this " + f.dataset.sample + "."); }
    var v = ev.target.closest && ev.target.closest("a[data-vt]"); if (v) { var t = v.querySelector("[data-vtn]") || v; t.style.viewTransitionName = "pubname"; }
  });
  document.addEventListener("submit", function (ev) { ev.preventDefault(); var m = ev.target.querySelector(".msg"); if (m) m.textContent = "Sample only, nothing was sent."; });

  /* Reveal on scroll (cheap: one observer, CSS does the rest). */
  function reveal() {
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    Array.prototype.forEach.call(document.querySelectorAll(".rv"), function (el) { io.observe(el); });
  }
  function toTop() { var b = document.getElementById("totop"); if (!b) return; b.onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); }; window.addEventListener("scroll", function () { b.classList.toggle("on", window.scrollY > 500); }, { passive: true }); }

  /* Review strip so the three samples are easy to compare. Not part of any design. */
  function reviewBar(cur) {
    var names = { a: "Tonight's Bill", b: "The River", c: "Blue & White", d: "The mix (C top, A body)" }, isPub = /pub\.html/.test(location.pathname);
    var dark = document.documentElement.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    var el = document.createElement("div"); el.className = "reviewbar";
    el.style.cssText = "display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;justify-content:center;padding:6px 10px;background:#000;color:#fff;font:600 12px/1.6 system-ui,sans-serif;position:relative;z-index:50";
    el.innerHTML = '<span style="opacity:.7">Sample ' + cur.toUpperCase() + ": " + names[cur] + "</span>" +
      ["a", "b", "c", "d"].filter(function (k) { return k !== cur; }).map(function (k) { return '<a style="color:#8fc0ff" href="../' + k + "/" + (isPub ? "pub.html" + location.search.replace(/[?&](now|theme)=[^&]*/g, "") : "") + '">See ' + k.toUpperCase() + "</a>"; }).join("") +
      '<a style="color:#8fc0ff" href="?' + (isPub ? "p=" + (qs.get("p") || "") + "&" : "") + "theme=" + (dark === "dark" ? "light" : "dark") + '">' + (dark === "dark" ? "Light version" : "Dark version") + "</a>" +
      '<a style="color:#8fc0ff" href="?' + (isPub ? "p=" + (qs.get("p") || "") + "&" : "") + "now=" + (fake ? "off" : "21:10") + '">' + (fake ? "Back to real time" : "Pretend it's 9:10pm") + "</a>" +
      '<a style="color:#8fc0ff" href="../">All samples</a>';
    document.body.insertBefore(el, document.body.firstChild);
  }

  window.WP = { S: S, load: load, on: on, pubFor: pubFor, pubBySlug: pubBySlug, eventsAt: eventsAt, MOODS: MOODS, moodCount: moodCount, goodFor: goodFor, status: status, splitTime: splitTime, startMin: startMin,
    today: today, now: now, REAL: REAL, DAY: DAY, iso: iso, dt: dt, add: add, esc: esc, slug: slug, hash: hash, rng: rng, DW: DW, DL: DL, MO: MO,
    dayName: dayName, longDate: longDate, shortDate: shortDate, fresh: fresh, weekendDays: weekendDays, maps: maps, pubHref: pubHref, evHref: evHref, clockText: clockText,
    isSaved: isSaved, heart: heart, count: count, reveal: reveal, toTop: toTop, reviewBar: reviewBar, qs: qs };
})();
