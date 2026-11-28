// Public data feeds: tonight.json, week.json and events.ics. Free to use with a link back.
import { SITE, loadData, feedEvents, todayISO, addDays } from "../../lib/render.js";

const CORS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=900" };

function ics(events) {
  const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => "\\" + c).replace(/\r?\n/g, " ");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WaterfordPubs.ie//Whats On//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:What's on in Waterford (WaterfordPubs.ie)"];
  events.forEach((e, i) => {
    const start = e.date.replace(/-/g, "");
    const end = addDays(e.end_date || e.date, 1).replace(/-/g, "");
    lines.push("BEGIN:VEVENT", "UID:" + start + "-" + i + "@waterfordpubs.ie", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + start, "DTEND;VALUE=DATE:" + end,
      "SUMMARY:" + esc(e.title + (e.time ? " (" + e.time + ")" : "")), "LOCATION:" + esc(e.venue + ", Waterford, Ireland"),
      "DESCRIPTION:" + esc(e.category + (e.note ? ". " + e.note : "") + ". From WaterfordPubs.ie"), "URL:" + (e.venue_url || e.source_url || SITE), "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export async function onRequestGet(context) {
  const name = String(context.params.name || "");
  if (["tonight.json", "week.json", "events.ics"].indexOf(name) < 0) return new Response("Not found", { status: 404 });
  const { data, pubs } = await loadData(context);
  const today = todayISO();
  const days = name === "tonight.json" ? 1 : 14;
  const events = feedEvents(data, pubs, today, days);
  if (name === "events.ics") return new Response(ics(events), { headers: { ...CORS, "Content-Type": "text/calendar; charset=utf-8" } });
  const body = {
    source: "WaterfordPubs.ie", site: SITE, about: "What's on in Waterford City, Ireland: pub gigs, trad sessions, quizzes, comedy, theatre and festivals. Updated daily.",
    licence: "Free to use with a visible credit and link to https://waterfordpubs.ie. Times can change; check with the venue.",
    from: today, to: addDays(today, days - 1), count: events.length, events,
  };
  return new Response(JSON.stringify(body, null, 1), { headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
}
