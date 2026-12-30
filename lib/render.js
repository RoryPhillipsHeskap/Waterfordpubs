// Server-side rendering for WaterfordPubs.ie route pages (Cloudflare Pages Functions).
// Each route returns the normal site with its own title, description, heading and listing
// so search engines and link previews see a real page for every pub, night and mood.

import { publicGigs } from "./guard.js";

export const SITE = "https://waterfordpubs.ie";

export const MOODS = [
  { k: "music", say: "have live music", slug: "live-music", h1: "Live music in Waterford", lead: "Bands, singers and sessions in Waterford City's pubs.", any: ["Live music", "Trad"], cats: ["Live music", "Trad", "DJ"] },
  { k: "sport", say: "show sport on TV", slug: "watch-the-match", h1: "Where to watch the match in Waterford", lead: "Waterford City pubs with the big games on screen.", any: ["Sport on TV"], fx: true },
  { k: "food", say: "serve food", slug: "pub-food", h1: "Pubs with good food in Waterford", lead: "From pub grub to a proper dinner in Waterford City.", any: ["Food"] },
  { k: "pool", say: "have a pool table", slug: "pool-tables", h1: "Pubs with pool tables in Waterford", lead: "Where to play a few frames in Waterford City.", any: ["Pool & games"] },
  { k: "trad", say: "host trad sessions", slug: "trad-sessions", h1: "Trad sessions in Waterford", lead: "Traditional music sessions in Waterford City's pubs.", any: ["Trad"], cats: ["Trad"] },
  { k: "quiz", say: "run a quiz or karaoke night", slug: "pub-quiz", h1: "Pub quizzes and karaoke in Waterford", lead: "Quiz nights and karaoke in Waterford City.", any: ["Quiz", "Karaoke"], cats: ["Quiz"] },
  { k: "late", say: "open late or have a DJ", slug: "late-bars", h1: "Late bars and DJs in Waterford", lead: "Where to go in Waterford City when nobody wants to go home yet.", any: ["Late bar", "Nightclub"], cats: ["DJ"] },
  { k: "sunday", say: "serve Sunday dinner or a carvery", slug: "sunday-dinner", h1: "Sunday dinner in Waterford", title: "Sunday dinner in Waterford: carveries and Sunday lunch, with times", lead: "Carveries, roasts and Sunday lunch in Waterford City's pubs and hotel bars.", any: ["Sunday dinner"] },
  { k: "quiet", say: "suit a quiet pint", slug: "quiet-pint", h1: "Quiet pubs in Waterford", lead: "Snugs, open fires and old-school bars in Waterford City.", any: ["Historic", "Open fire"] },
];

export const NIGHTS = ["tonight", "tomorrow", "this-weekend"];
export const PAGES = ["pubs", "areas", "sport", "whats-on", "theatre-royal", "christmas", "add-a-gig", "advertise"];
const AREAS = ["John Street", "Viking Triangle", "The Quay", "Ballybricken", "City centre", "Dunmore Road", "Suburbs", "Ferrybank", "Nearby", "Hotel bars", "City"];

const DW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function slug(n) {
  return String(n).toLowerCase().replace(/&/g, " and ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// "Tonight" runs until 5am, Irish time, the same as the site itself.
function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin" }).format(new Date(Date.now() - 5 * 3600e3));
}
const toDate = (iso) => new Date(iso + "T12:00:00Z");
const addDays = (iso, n) => new Date(toDate(iso).getTime() + n * 86400e3).toISOString().slice(0, 10);
const longDate = (iso) => { const d = toDate(iso); return DW[d.getUTCDay()] + " " + d.getUTCDate() + " " + MO[d.getUTCMonth()]; };
const shortDate = (iso) => { const d = toDate(iso); return DW[d.getUTCDay()].slice(0, 3) + " " + d.getUTCDate() + " " + MO[d.getUTCMonth()].slice(0, 3); };

const IG = "https://www.instagram.com/waterfordpubs/", FB = "https://www.facebook.com/profile.php?id=61597116749640";
const ORG = { "@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", name: "WaterfordPubs.ie", url: SITE, logo: SITE + "/icons/icon-512.png",
  description: "Independent daily guide to what's on in Waterford City's pubs: live music, trad sessions, sport on TV, quizzes and food.", sameAs: [IG, FB] };

// Fit a line into a length without cutting a word in half.
function fitLen(parts, max) {
  let out = "";
  for (const part of parts) { if (!part) continue; const next = out ? out + " " + part : part; if (next.length > max) continue; out = next; }
  return out;
}
const HOOK = [["Live music", "live music"], ["Trad", "trad sessions"], ["Sport on TV", "sport on TV"], ["Sunday dinner", "Sunday dinner"], ["Food", "food"], ["Quiz", "quiz nights"], ["Karaoke", "karaoke"], ["Late bar", "late bar"], ["Cocktails", "cocktails"], ["Pool & games", "pool"], ["Craft beer", "craft beer"]];
const hooksFor = (p) => HOOK.filter((h) => p.f.indexOf(h[0]) >= 0).map((h) => h[1]);
const VAGUE = ["Waterford City", "City centre", "City", "Suburbs", "Nearby", "John Street", "Viking Triangle", "The Quay", "Ballybricken", "Dunmore Road", "Ferrybank"];
const realAddr = (p) => !!p.a && VAGUE.indexOf(p.a) < 0;
function pubTitle(p) {
  const name = /waterford/i.test(p.n) ? p.n : p.n + ", Waterford";
  const h = hooksFor(p), end = " | WaterfordPubs.ie";
  const tries = [];
  if (h.length > 1) tries.push(name + ": what's on, " + h[0] + " & " + h[1] + end, name + ": what's on, " + h[0] + " & " + h[1]);
  if (h.length) tries.push(name + ": what's on & " + h[0] + end, name + ": what's on & " + h[0]);
  tries.push(name + ": what's on this week" + end, name + ": what's on this week");
  return tries.find((t) => t.length <= 65) || tries[tries.length - 1];
}
function gigWhen(e) { return shortDate(e.day || e.s) + (e.time ? ", " + e.time : ""); }
function pubDesc(p, up) {
  const addr = realAddr(p) ? p.a + ", Waterford" : "Waterford City";
  const h = hooksFor(p).slice(0, 3);
  const feat = h.length ? h.join(", ").replace(/^./, (c) => c.toUpperCase()) + "." : "";
  return fitLen([
    p.n + ", " + addr + ".",
    up.length ? "Next: " + up[0].t + ", " + gigWhen(up[0]) + "." : "",
    feat,
    p.d || "",
    up.length > 1 ? up.length + " events in the next two weeks." : "",
    "See what's on, checked daily.",
  ], 158);
}
// Short questions and answers people (and AI assistants) ask about a pub. Only facts we hold.
function pubFaq(p, up) {
  const qa = [], has = (f) => p.f.indexOf(f) >= 0;
  const addr = realAddr(p);
  const area = p.ar && ["City", "Suburbs", "Nearby", "Hotel bars"].indexOf(p.ar) < 0 && p.a.indexOf(p.ar) < 0 ? " (" + p.ar + ")" : "";
  qa.push(["What's on at " + p.n + " this week?",
    up.length ? "Coming up at " + p.n + ": " + up.slice(0, 4).map((e) => e.t + " (" + gigWhen(e) + ")").join("; ") + (up.length > 4 ? "; and " + (up.length - 4) + " more" : "") + ". WaterfordPubs.ie checks listings every day."
      : "Nothing is listed at " + p.n + " for the next two weeks yet. WaterfordPubs.ie checks listings every day, so look again closer to the night."]);
  qa.push(["Where is " + p.n + "?", addr ? p.n + " is at " + p.a + area + " in Waterford City, Ireland." : p.n + " is in Waterford City, Ireland" + (p.a && p.a !== "Waterford City" && p.a !== "City" ? " (" + p.a + ")" : "") + ". We have not confirmed the street address yet."]);
  const music = up.filter((e) => ["Live music", "Trad"].indexOf(e.c) >= 0);
  if (has("Live music") || has("Trad") || music.length) qa.push(["Is there live music at " + p.n + "?",
    "Yes. " + p.n + (has("Trad") ? " hosts trad sessions" + (has("Live music") ? " and live music" : "") : " has live music") + "." + (music.length ? " Next up: " + music[0].t + ", " + gigWhen(music[0]) + "." : " See its page on WaterfordPubs.ie for the next date.")]);
  if (has("Sport on TV")) qa.push(["Does " + p.n + " show the match?", "Yes, " + p.n + " shows sport on TV. This week's fixtures are at waterfordpubs.ie/sport."]);
  if (has("Food")) qa.push(["Does " + p.n + " serve food?", "Yes, " + p.n + " serves food. Check with the pub for serving times."]);
  if (p.sun) qa.push(["Does " + p.n + " do Sunday dinner?", "Yes. " + sunLine(p) + ". Times can change, so check with " + p.n + " before you go."]);
  if (p.hours) qa.push(["What time does " + p.n + " open?", p.n + ": " + p.hours + ". Hours can change, so check with the pub."]);
  return qa;
}

function eventsOn(data, iso) {
  const wd = toDate(iso).getUTCDay();
  const out = [];
  for (const e of data.events) {
    if (e.e ? e.s <= iso && e.e >= iso : e.s === iso) out.push(e);
  }
  for (const w of data.weekly) {
    if (w.wd === wd) out.push({ t: w.t, v: w.v, s: iso, time: w.time, c: w.c, d: w.d, src: w.src, weekly: 1 });
  }
  return out;
}

function eventsBetween(data, from, days) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < days; i++) {
    const day = addDays(from, i);
    for (const e of eventsOn(data, day)) {
      const key = e.t + "|" + e.v + "|" + (e.e ? e.s : day);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...e, day: e.e ? e.s : day });
    }
  }
  return out;
}

const pubFor = (pubs, venue) => pubs.find((p) => venue.indexOf(p.n) === 0);

function eventLine(e, pubs, withDay) {
  const p = pubFor(pubs, e.v);
  const venue = p ? '<a href="pub/' + slug(p.n) + '">' + esc(e.v) + "</a>" : esc(e.v);
  const when = [withDay ? (e.e ? shortDate(e.s) + " to " + shortDate(e.e) : shortDate(e.day || e.s)) : "", e.time || ""].filter(Boolean).join(", ");
  return "<li><b>" + esc(e.t) + "</b> at " + venue + (when ? " · " + esc(when) : "") + (e.free ? " · Free" : "") + "</li>";
}

function sunLine(p) {
  return p.sun.w + (p.sun.t ? ", from " + p.sun.t + (p.sun.to ? " to " + p.sun.to : "") + " on Sundays" : "");
}

function pubLine(p) {
  return '<li><a href="pub/' + slug(p.n) + '"><b>' + esc(p.n) + "</b></a>" + (p.a && p.a !== "Waterford City" ? ", " + esc(p.a) : "") + (p.d ? " · " + esc(p.d) : "") + "</li>";
}

function eventLD(e, day) {
  return {
    "@context": "https://schema.org", "@type": "Event", name: e.t, startDate: e.e ? e.s : day, endDate: e.e || day,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: e.v, address: { "@type": "PostalAddress", addressLocality: "Waterford", addressCountry: "IE" } },
    url: /^https?:/.test(e.src || "") ? e.src : undefined,
  };
}

const lc = (t) => t.charAt(0).toLowerCase() + t.slice(1);
function listSentence(evs, max) {
  const names = evs.slice(0, max).map((e) => e.t + " at " + e.v + (e.time ? " (" + e.time + ")" : ""));
  if (!names.length) return "";
  const more = evs.length - names.length;
  return names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + (more > 0 ? ", " + names[names.length - 1] + " and " + more + " more" : " and " + names[names.length - 1]);
}
// One plain sentence that answers "what's on?" for a day or span.
export function nightAnswer(data, from, days, label, max = 3, brief = false) {
  const evs = eventsBetween(data, from, days);
  const gigs = evs.filter((e) => !e.e), runs = evs.filter((e) => e.e);
  const when = days > 1 ? shortDate(from) + " to " + shortDate(addDays(from, days - 1)) : longDate(from);
  if (!evs.length) return "Nothing is listed yet for " + label + " (" + when + ") in Waterford City. Listings are updated every day.";
  return label.charAt(0).toUpperCase() + label.slice(1) + " in Waterford City (" + when + ") there " + (gigs.length === 1 ? "is 1 event" : "are " + gigs.length + " events") + " on" +
    (gigs.length ? ", including " + listSentence(gigs, max) : "") + "." +
    (runs.length && !brief ? " Also running: " + runs.slice(0, 3).map((e) => e.t).join(", ") + "." : "");
}
export function feedEvents(data, pubs, from, days) {
  return eventsBetween(data, from, days).map((e) => {
    const p = pubFor(pubs, e.v);
    return { title: e.t, venue: e.v, venue_url: p ? SITE + "/pub/" + slug(p.n) : null, date: e.e ? e.s : e.day, end_date: e.e || null, time: e.time || null,
      category: e.c, free: !!e.free, tickets: !!e.tix, weekly: !!e.weekly, note: e.d || null, source_url: /^https?:/.test(e.src || "") ? e.src : null };
  });
}
export { todayISO, addDays };

function build(route, data, pubs, sport) {
  const today = todayISO();

  if (route.type === "home") {
    const evs = eventsBetween(data, today, 1);
    return { path: "/", home: true, title: "What's on in Waterford tonight: pubs, live music and sport | WaterfordPubs.ie",
      desc: nightAnswer(data, today, 1, "tonight").slice(0, 300), h1: "", body: "",
      hsum: nightAnswer(data, today, 1, "tonight", 2, true),
      ld: [ORG, { "@context": "https://schema.org", "@type": "WebSite", name: "WaterfordPubs.ie", url: SITE, publisher: { "@id": SITE + "/#org" } }].concat(evs.slice(0, 40).map((e) => eventLD(e, e.day))), client: null };
  }

  if (route.type === "pub") {
    if (route.slug === "the-example-arms") {
      // Demo featured listing for pub owners. Not a real pub: kept out of the data, the sitemap and search engines.
      return { path: "/pub/the-example-arms", title: "Example featured listing | WaterfordPubs.ie", desc: "A demo of how a featured pub looks on WaterfordPubs.ie. The Example Arms is not a real pub.", h1: "The Example Arms",
        body: "<p>Demo listing. The Example Arms is not a real pub. This page shows how a featured pub looks on WaterfordPubs.ie.</p>", ld: [], noindex: true, client: { type: "pub", name: "The Example Arms", faq: [], demo: 1 } };
    }
    const p = pubs.find((x) => slug(x.n) === route.slug);
    if (!p) return null;
    const up = eventsBetween(data, today, 14).filter((e) => e.v.indexOf(p.n) === 0).slice(0, 12);
    const where = p.a && p.a !== "Waterford City" ? p.a + ", Waterford" : "Waterford City";
    const feats = p.f.length ? p.f.join(", ") : "";
    const faq = pubFaq(p, up);
    const same = [p.fb, p.ig ? "https://www.instagram.com/" + String(p.ig).replace(/^@/, "") + "/" : null].filter(Boolean);
    return {
      path: "/pub/" + route.slug,
      title: pubTitle(p),
      desc: pubDesc(p, up),
      h1: p.n,
      body:
        "<p>" + esc(p.n + " is a pub " + (p.a && p.a !== "Waterford City" ? "at " + p.a + " in" : "in") + " Waterford City." + (p.d ? " " + p.d : "") + (feats ? " It has " + p.f.map(lc).join(", ") + "." : "") + (up.length ? " Coming up: " + listSentence(up.map((e) => ({ ...e, v: shortDate(e.day) })), 2).replace(/ at /g, " on ") + "." : "")) + "</p>" +
        (feats ? "<p>" + esc(feats) + "</p>" : "") +
        (p.facts && p.facts.length ? "<ul>" + p.facts.map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul>" : "") +
        "<h2>Coming up at " + esc(p.n) + "</h2>" +
        (up.length ? "<ul>" + up.map((e) => eventLine(e, [], true)).join("") + "</ul>" : "<p>Nothing listed yet. Run this pub? Claim it free and add your gigs.</p>") +
        "<h2>Quick answers</h2>" + faq.map((x) => "<h3>" + esc(x[0]) + "</h3><p>" + esc(x[1]) + "</p>").join("") +
        "<p>Tonight's gigs in Waterford, every day at 5pm: follow WaterfordPubs.ie on <a href=\"" + IG + "\">Instagram</a> and <a href=\"" + FB + "\">Facebook</a>.</p>",
      ld: [
        { "@context": "https://schema.org", "@type": "BarOrPub", name: p.n, url: SITE + "/pub/" + route.slug, description: p.d || undefined,
          address: { "@type": "PostalAddress", streetAddress: p.a && p.a !== "Waterford City" ? p.a : undefined, addressLocality: "Waterford", addressCountry: "IE" },
          amenityFeature: p.f.length ? p.f.map((f) => ({ "@type": "LocationFeatureSpecification", name: f, value: true })) : undefined,
          sameAs: same.length ? same : undefined },
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((x) => ({ "@type": "Question", name: x[0], acceptedAnswer: { "@type": "Answer", text: x[1] } })) },
        { "@context": "https://schema.org", "@type": "WebPage", url: SITE + "/pub/" + route.slug, name: p.n + ", Waterford", dateModified: today, publisher: ORG },
        ...up.map((e) => eventLD(e, e.day)),
      ],
      client: { type: "pub", name: p.n, faq },
    };
  }

  if (route.type === "night") {
    let from = today, days = 1, label = "tonight";
    if (route.slug === "tomorrow") { from = addDays(today, 1); label = "tomorrow"; }
    if (route.slug === "this-weekend") {
      const wd = toDate(today).getUTCDay();
      const on = wd === 5 || wd === 6 || wd === 0;
      from = on ? today : addDays(today, 5 - wd);
      days = wd === 0 ? 1 : on ? 8 - wd : 3;
      label = "this weekend";
    }
    const evs = eventsBetween(data, from, days);
    const span = days > 1 ? shortDate(from) + " to " + shortDate(addDays(from, days - 1)) : longDate(from);
    return {
      path: "/" + route.slug,
      title: "What's on in Waterford " + label + " (" + (days > 1 ? span : shortDate(from)) + ") | WaterfordPubs.ie",
      desc: nightAnswer(data, from, days, label).slice(0, 300),
      h1: "What's on in Waterford " + label,
      body: "<p>" + esc(nightAnswer(data, from, days, label)) + "</p>" +
        (evs.length ? "<ul>" + evs.map((e) => eventLine(e, pubs, days > 1)).join("") + "</ul>" : "<p>Nothing listed yet. Check back later today.</p>"),
      ld: evs.slice(0, 40).map((e) => eventLD(e, e.day)),
      client: { type: "night", slug: route.slug },
    };
  }

  if (route.type === "page") {
    const base = { path: "/" + route.slug, ld: [], client: { type: "page", slug: route.slug } };
    if (route.slug === "pubs") {
      const sorted = pubs.slice().sort((a, b) => a.n.replace(/^The /, "").localeCompare(b.n.replace(/^The /, "")));
      return { ...base, title: "All " + pubs.length + " pubs in Waterford City, A to Z | WaterfordPubs.ie",
        desc: "Every pub in Waterford City in one list: " + pubs.length + " pubs with what they offer, where they are and what's on. Search by name, street or area.",
        h1: "Pubs in Waterford City", body: "<p>" + pubs.length + " pubs, from John Street to the Dunmore Road.</p><ul>" + sorted.map(pubLine).join("") + "</ul>" };
    }
    if (route.slug === "areas") {
      const groups = AREAS.map((a) => [a, pubs.filter((x) => x.ar === a)]).filter((g) => g[1].length);
      return { ...base, title: "Waterford pubs by area: John Street, Viking Triangle, the Quay and more | WaterfordPubs.ie",
        desc: "Find a pub by area in Waterford City: John Street, the Viking Triangle, the Quay, Ballybricken, the city centre, Dunmore Road, Ferrybank and the suburbs.",
        h1: "Waterford pubs by area", body: "<p>Every part of town has its own kind of night.</p>" + groups.map((g) => "<h2>" + esc(g[0] === "City" ? "Elsewhere in the city" : g[0]) + " (" + g[1].length + ")</h2><ul>" + g[1].map(pubLine).join("") + "</ul>").join("") };
    }
    if (route.slug === "sport") {
      const fx = (sport.fixtures || []).filter((f) => f.s >= today).slice(0, 14);
      const blues = sport.blues || {};
      const list = pubs.filter((x) => x.f.indexOf("Sport on TV") >= 0);
      return { ...base, title: "Sport in Waterford pubs: this week's matches and Waterford FC | WaterfordPubs.ie",
        desc: "This week's big matches, the latest on Waterford FC (the Blues) and the " + list.length + " Waterford City pubs showing sport.",
        h1: "Sport in Waterford's pubs", body: "<p>This week's matches, the latest on the Blues, and where to watch.</p>" + (blues.note ? "<h2>Waterford FC</h2><ul><li>" + esc(blues.note) + "</li></ul>" : "") +
          (fx.length ? "<h2>Matches this week</h2><ul>" + fx.map((f) => "<li><b>" + esc(f.t) + "</b> · " + esc(shortDate(f.s)) + (f.time ? ", " + esc(f.time) : "") + " · " + esc(f.comp) + "</li>").join("") + "</ul>" : "") +
          "<h2>Pubs showing sport (" + list.length + ")</h2><ul>" + list.map(pubLine).join("") + "</ul>" };
    }
    if (route.slug === "whats-on") {
      const evs = eventsBetween(data, today, 14);
      return { ...base, title: "What's on in Waterford: the next two weeks, day by day | WaterfordPubs.ie",
        desc: "Everything on in Waterford City over the next two weeks: " + evs.length + " gigs, trad sessions, quizzes, comedy, theatre and festivals. Updated every day.",
        h1: "What's on in Waterford", body: "<p>The next two weeks in Waterford City, updated every day.</p><ul>" + evs.map((e) => eventLine(e, pubs, true)).join("") + "</ul>",
        ld: evs.slice(0, 40).map((e) => eventLD(e, e.day)) };
    }
    if (route.slug === "christmas") {
      const y = today.slice(0, 4), start = y + "-12-01", end = (+y + 1) + "-01-01";
      const from = today > start ? today : start;
      const days = from > end ? 0 : Math.round((toDate(end) - toDate(from)) / 86400e3) + 1;
      const all = days ? eventsBetween(data, from, days) : [];
      const runs = all.filter((e) => e.e), dated = all.filter((e) => !e.e && !e.weekly);
      const big = [[y + "-12-24", "Christmas Eve"], [y + "-12-26", "St Stephen's Day"], [y + "-12-31", "New Year's Eve"]]
        .filter((b) => b[0] >= from).map((b) => [b, dated.filter((e) => e.day === b[0])]);
      const byWeek = [];
      const bigDays = big.map((b) => b[0][0]);
      for (const e of dated.filter((x) => bigDays.indexOf(x.day) < 0)) {
        const d = toDate(e.day), mon = addDays(e.day, -((d.getUTCDay() + 6) % 7));
        let w = byWeek.find((x) => x.k === mon);
        if (!w) byWeek.push((w = { k: mon, evs: [] }));
        w.evs.push(e);
      }
      const intro = dated.length
        ? dated.length + " Christmas and New Year events are listed in Waterford City" + (runs.length ? ", plus " + runs.slice(0, 2).map((e) => e.t).join(" and ") + " running through the season" : "") + ". Pubs in Ireland are closed on Christmas Day, so plan around it."
        : "The Christmas and New Year guide for Waterford City fills up from November. Check back soon.";
      return { ...base, title: "Christmas and New Year's Eve in Waterford " + y + ": gigs, pubs and Winterval | WaterfordPubs.ie",
        desc: (intro + " Christmas Eve, St Stephen's night and New Year's Eve in one place.").slice(0, 300),
        h1: "Christmas and New Year in Waterford",
        body: "<p>" + esc(intro) + "</p>" +
          (runs.length ? "<h2>Running all season</h2><ul>" + runs.map((e) => eventLine(e, pubs, true)).join("") + "</ul>" : "") +
          big.map(([b, evs]) => "<h2>" + esc(b[1]) + " (" + esc(shortDate(b[0])) + ")</h2>" + (evs.length ? "<ul>" + evs.map((e) => eventLine(e, pubs, false)).join("") + "</ul>" : "<ul><li>Nothing listed yet. Pubs announce these nights late, so check back.</li></ul>")).join("") +
          byWeek.map((w) => "<h2>Week of " + esc(shortDate(w.k)) + "</h2><ul>" + w.evs.map((e) => eventLine(e, pubs, true)).join("") + "</ul>").join(""),
        ld: dated.slice(0, 40).map((e) => eventLD(e, e.day)) };
    }
    if (route.slug === "theatre-royal") {
      const shows = data.events.filter((e) => e.v.indexOf("Theatre Royal") === 0 && (e.e || e.s) >= today).sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
      const next = shows.filter((e) => e.s >= today)[0] || shows[0];
      const when = (e) => (e.e ? shortDate(e.s) + " to " + shortDate(e.e) : shortDate(e.s)) + (e.time ? ", " + e.time : "");
      const months = [];
      for (const e of shows) { const k = (e.s < today ? today : e.s).slice(0, 7); let g = months.find((x) => x.k === k); if (!g) months.push((g = { k, evs: [] })); g.evs.push(e); }
      return { ...base, title: "Theatre Royal Waterford: what's on, all " + shows.length + " shows and dates | WaterfordPubs.ie",
        desc: fitLen(["What's on at the Theatre Royal, The Mall, Waterford.", next ? "Next: " + next.t + ", " + when(next) + "." : "", shows.length + " shows listed, from panto and comedy to concerts.", "Checked daily."], 158),
        h1: "What's on at the Theatre Royal",
        body: "<p>" + esc("Every show we know of at the Theatre Royal on The Mall, Waterford: " + shows.length + " listed" + (next ? ", starting with " + next.t + " (" + when(next) + ")" : "") + ".") + "</p>" +
          months.map((g) => "<h2>" + esc(MO[+g.k.slice(5) - 1] + " " + g.k.slice(0, 4)) + "</h2><ul>" + g.evs.map((e) => "<li><b>" + esc(e.t) + "</b> · " + esc(when(e)) + " · " + esc(e.c) + "</li>").join("") + "</ul>").join("") +
          '<p>Tickets and the full programme are at the Theatre Royal box office, <a href="https://theatreroyal.ie/">theatreroyal.ie</a>. Dates can change and shows sell out, so check there before you travel.</p>',
        ld: [{ "@context": "https://schema.org", "@type": "PerformingArtsTheater", name: "Theatre Royal Waterford", url: "https://theatreroyal.ie/", address: { "@type": "PostalAddress", streetAddress: "The Mall", addressLocality: "Waterford", addressCountry: "IE" } }].concat(shows.slice(0, 40).map((e) => eventLD(e, e.s))) };
    }
    if (route.slug === "add-a-gig") {
      return { ...base, title: "Add your gig to WaterfordPubs.ie, free | WaterfordPubs.ie",
        desc: "Run a pub or play in a band in Waterford? Add your gig in under a minute. It's free, and most are live within minutes of you confirming your email.",
        h1: "Add your gig", body: "<p>Run a pub or play in a band? List your gig free. Confirm your email and most gigs are live within minutes.</p>" };
    }
    if (route.slug === "advertise") {
      return { ...base, title: "Advertise with WaterfordPubs.ie: featured pubs and sponsors | WaterfordPubs.ie",
        desc: "Put your pub or business in front of people deciding where to go in Waterford tonight. Every pub is listed free; featured spots and sponsorships are clearly labelled.",
        h1: "Advertise with WaterfordPubs.ie", body: "<p>Reach people at the moment they're deciding where to go. Every pub is listed free. A featured pub listing or a local business spot is &euro;29 a month, and featured listings are free until 28 February 2027.</p>" };
    }
    return null;
  }

  if (route.type === "mood") {
    const m = MOODS.find((x) => x.slug === route.slug);
    if (!m) return null;
    const list = pubs.filter((p) => m.any.some((t) => p.f.indexOf(t) >= 0));
    const evs = m.cats ? eventsBetween(data, today, 7).filter((e) => m.cats.indexOf(e.c) >= 0).slice(0, 30) : [];
    const fx = m.fx ? (sport.fixtures || []).filter((f) => f.s >= today).slice(0, 10) : [];
    return {
      path: "/" + m.slug,
      title: (m.title || m.h1 + ": " + list.length + " pubs" + (evs.length ? " and what's on this week" : "")) + " | WaterfordPubs.ie",
      desc: m.lead + " " + list.length + " pubs listed" + (evs.length ? ", with " + evs.length + " nights coming up in the next week" : "") + ". Updated every day.",
      h1: m.h1,
      body: "<p>" + esc(list.length + " pubs in Waterford City " + m.say + ", including " + list.slice(0, 4).map((x) => x.n).join(", ") + "." + (evs.length ? " Coming up this week: " + listSentence(evs.map((e) => ({ ...e, time: shortDate(e.day) + (e.time ? ", " + e.time : "") })), 3) + "." : "")) + "</p>" +
        (evs.length ? "<h2>On in the next 7 days</h2><ul>" + evs.map((e) => eventLine(e, pubs, true)).join("") + "</ul>" : "") +
        (fx.length ? "<h2>Matches coming up</h2><ul>" + fx.map((f) => "<li><b>" + esc(f.t) + "</b> · " + esc(shortDate(f.s)) + (f.time ? ", " + esc(f.time) : "") + " · " + esc(f.comp) + "</li>").join("") + "</ul>" : "") +
        "<h2>" + list.length + " pubs</h2><ul>" + list.map(m.k === "sunday" ? (x) => '<li><a href="pub/' + slug(x.n) + '"><b>' + esc(x.n) + "</b></a>" + (x.a && x.a !== "Waterford City" ? ", " + esc(x.a) : "") + (x.sun ? " · " + esc(sunLine(x)) : "") + "</li>" : pubLine).join("") + "</ul>" +
        (m.k === "sunday" ? "<p>Times are the ones each place publishes and can change, so ring ahead for a big group. Run a pub that does Sunday dinner? Claim your page and add it free.</p>" : ""),
      ld: evs.slice(0, 30).map((e) => eventLD(e, e.day)),
      client: { type: "mood", k: m.k },
    };
  }
  return null;
}

async function asset(context, path) {
  const r = await context.env.ASSETS.fetch(new URL(path, context.request.url));
  if (!r.ok) throw new Error("asset " + path + " " + r.status);
  return r;
}

export async function loadData(context) {
  const [ev, pb, sp] = await Promise.all([
    asset(context, "/data/events.json").then((r) => r.json()),
    asset(context, "/data/pubs.json").then((r) => r.json()),
    asset(context, "/data/sport.json").then((r) => r.json()),
  ]);
  let extra = [];
  try { extra = await publicGigs(context.env, context.request); } catch (e) { /* visitor gigs are optional */ }
  return { data: { events: ev.events.concat(extra), weekly: ev.weekly || [] }, pubs: pb.pubs, sport: sp };
}

export async function renderPage(context, route) {
  const [{ data, pubs, sport }, shell] = await Promise.all([loadData(context), asset(context, "/").then((r) => r.text())]);
  const page = build(route, data, pubs, sport);
  if (!page) {
    // Unknown pub or page: send the "page not found" page with a real 404 status.
    let missing = shell;
    for (const p of ["/404.html", "/404"]) {
      try { missing = await asset(context, p).then((r) => r.text()); break; } catch (e) { /* try the next address, else fall back to the home shell */ }
    }
    return new Response(missing, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
  const canon = SITE + page.path;
  const head =
    '<base href="/">' +
    "<title>" + esc(page.title) + "</title>" +
    '<meta name="description" content="' + esc(page.desc) + '">' +
    '<link rel="canonical" href="' + canon + '">' +
    (page.noindex ? '<meta name="robots" content="noindex">' : "") +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="WaterfordPubs.ie">' +
    '<meta property="og:title" content="' + esc(page.title) + '"><meta property="og:description" content="' + esc(page.desc) + '"><meta property="og:url" content="' + canon + '">' +
    (/^[\w-]{10,60}$/.test(context.env.TURNSTILE_SITEKEY || "") ? '<script>window.__TS="' + context.env.TURNSTILE_SITEKEY + '"</script>' : "") +
    (page.client ? "<script>window.__ROUTE=" + JSON.stringify(page.client).replace(/</g, "\\u003c") + "</script>" : "") +
    (page.ld.length ? '<script type="application/ld+json">' + JSON.stringify(page.ld).replace(/</g, "\\u003c") + "</script>" : "");
  // The page's own heading and opening line go in a header band; the plain listing sits under it.
  // The page script hides the plain listing once it has drawn the full page.
  const lead = (/^<p>[\s\S]*?<\/p>/.exec(page.body) || [""])[0];
  const block = page.home ? "" : '<section class="ssr" id="ssr"><header class="ph"><div class="wrap"><h1>' + esc(page.h1) + "</h1>" + lead + '</div></header><div class="wrap ssrb" id="ssrb">' + page.body.slice(lead.length) + "</div></section>";
  const kind = page.home ? "home" : route.type === "page" ? route.slug : route.type;

  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta name="description"[^>]*>/, "")
    .replace(/<link rel="canonical"[^>]*>/, "")
    .replace(/<meta property="og:(?!image)[^>]*>/g, "")
    .replace('<meta name="viewport"', head + '<meta name="viewport"')
    .replace("<body>", '<body class="pg-' + kind + '">')
    .replace(/<!--HOME-->[\s\S]*?<!--\/HOME-->/, (m) => (page.home ? m : "")) // the home page's opening block is only sent on the home page
    .replace("<!--SSR-->", block)
    .replace("<!--HSUM-->", page.hsum ? esc(page.hsum) : "");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
