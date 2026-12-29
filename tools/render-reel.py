#!/usr/bin/env python3
"""Makes the daily "Tonight in Waterford" short video (1080x1920, for Instagram and Facebook Reels).

  python3 tools/render-reel.py social/out/reel-today.mp4          tonight's listings
  python3 tools/render-reel.py out.mp4 --nye                    New Year's Eve listings (31 December this year)
  python3 tools/render-reel.py out.mp4 --frames 1.2,4.5,9         also saves still frames at those seconds, to check by eye

It reads the same listings as the daily image (node tools/render-instagram.mjs --feed), films social/reel.html
frame by frame in a headless browser and encodes it with ffmpeg. Needs python playwright, google-chrome and ffmpeg.
Sound comes from social/reel-music.mp3.
Prints one line of JSON: {"file", "seconds", "listed", "shown"}; "listed": 0 means nothing is on, and no video is made.
"""
import asyncio, datetime, functools, http.server, json, os, re, subprocess, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS, MAX_ROWS = 30, 5

def fit(text, limit):
    """Shorten at a word break with an ellipsis, never mid-word."""
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    cut = text[:limit - 1].rsplit(" ", 1)[0].rstrip(" ,:;-")
    return cut + "\u2026"


def minutes(t):
    m = re.match(r"^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$", (t or "").strip(), re.I)
    if not m: return 24 * 60
    h = int(m.group(1)) % 12 + (12 if m.group(3).lower() == "pm" else 0)
    return h * 60 + int(m.group(2) or 0)

def listings():
    feed = json.loads(subprocess.check_output(["node", "tools/render-instagram.mjs", "--feed"], cwd=ROOT))
    day = feed["from"]
    tonight = [e for e in feed["events"] if e["date"] == day and not e.get("end_date")]
    # Evening things first (from 5pm), named one-off acts ahead of weekly nights, then by time.
    tonight.sort(key=lambda e: (minutes(e.get("time")) < 17 * 60, bool(e.get("weekly")), minutes(e.get("time"))))
    d = datetime.date.fromisoformat(day)
    rows = [{"title": fit(e["title"], 64), "venue": fit(re.sub(r"\s*\(.*?\)$", "", e["venue"]), 40), "time": e.get("time") or ""} for e in tonight[:MAX_ROWS]]
    return {"tag": d.strftime("%A ") + str(d.day) + d.strftime(" %b") + " · Waterford City", "count": len(tonight), "more": max(0, len(tonight) - len(rows)), "rows": rows}

def sunday():
    """Where to get Sunday dinner today: pubs with a "sun" entry in data/pubs.json, earliest serving first."""
    pubs = [p for p in json.load(open(os.path.join(ROOT, "data", "pubs.json")))["pubs"] if p.get("sun")]
    pubs.sort(key=lambda p: (minutes(p["sun"].get("t")), p["n"]))
    d = datetime.date.today()
    rows = [{"title": fit(re.sub(r"\s*\(.*?\)$", "", p["n"]), 40), "venue": fit((p["sun"].get("short") or p["sun"]["w"]) + (", until " + p["sun"]["to"] if p["sun"].get("to") else ""), 58), "time": p["sun"].get("t") or ""} for p in pubs[:MAX_ROWS]]
    return {"tag": d.strftime("%A ") + str(d.day) + d.strftime(" %b") + " · Waterford City", "count": len(pubs), "more": max(0, len(pubs) - len(rows)), "rows": rows,
            "w1": "Sunday", "w2": "dinner?", "unit": "SPOTS", "nowhen": "TODAY", "endline": "Times and more: link in bio", "endh": "Sunday dinner.<br>Sorted."}

def nye():
    """New Year's Eve: everything listed for 31 December this year, timed evening events first."""
    y = datetime.date.today().year
    day = "%d-12-31" % y
    ev = [e for e in json.load(open(os.path.join(ROOT, "data", "events.json")))["events"] if e.get("s") == day and not e.get("e")]
    ev.sort(key=lambda e: (not e.get("time"), minutes(e.get("time")), e["v"]))
    rows = [{"title": fit(e["t"], 64), "venue": fit(re.sub(r"\s*\(.*?\)$", "", e["v"]), 40), "time": e.get("time") or ""} for e in ev[:MAX_ROWS]]
    return {"tag": "Thursday 31 Dec · Waterford City" if y == 2026 else "31 Dec · Waterford City", "count": len(ev), "more": max(0, len(ev) - len(rows)), "rows": rows,
            "w1": "New Year's", "w1px": 100, "w2": "Eve?", "unit": "EVENTS", "nowhen": "ON THE NIGHT", "endline": "The full list: link in bio", "endh": "New Year's Eve.<br>Sorted."}

async def main():
    out = sys.argv[1]
    stills = [float(x) for x in sys.argv[sys.argv.index("--frames") + 1].split(",")] if "--frames" in sys.argv else []
    data = sunday() if "--sunday" in sys.argv else nye() if "--nye" in sys.argv else listings()
    if not data["count"]:
        print(json.dumps({"file": None, "listed": 0})); return
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    handler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome", args=["--no-sandbox", "--disable-gpu"])
        page = await browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        await page.add_init_script("window.REEL = " + json.dumps(data))
        await page.goto("http://127.0.0.1:%d/social/reel.html" % srv.server_port)
        await page.evaluate("document.fonts.ready")
        dur = await page.evaluate("window.DURATION")
        for s in stills:
            await page.evaluate("setTime(%f)" % s)
            await page.screenshot(path=out.rsplit(".", 1)[0] + "-%04.1fs.jpg" % s, type="jpeg", quality=92)
        tmp = out.rsplit(".", 1)[0] + ".part.mp4"
        # Sound: social/reel-music.mp3 (an original track made for the site), faded out at the end. Silent if the file is missing.
        music = os.path.join(ROOT, "social", "reel-music.mp3")
        sound = (["-i", music, "-af", "afade=t=in:d=0.15,afade=t=out:st=%.2f:d=0.9" % (dur - 0.9)] if os.path.exists(music)
                 else ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"])
        ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-"] + sound +
                              ["-map", "0:v", "-map", "1:a", "-t", "%.2f" % dur, "-c:v", "libx264", "-crf", "22", "-preset", "medium", "-pix_fmt", "yuv420p",
                               "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-movflags", "+faststart", tmp], stdin=subprocess.PIPE)
        for i in range(int(dur * FPS)):
            await page.evaluate("setTime(%f)" % (i / FPS))
            ff.stdin.write(await page.screenshot(type="jpeg", quality=92))
        ff.stdin.close()
        if ff.wait() != 0: sys.exit("ffmpeg failed")
        os.replace(tmp, out)
        await browser.close()
    print(json.dumps({"file": out, "seconds": round(dur, 1), "listed": data["count"], "shown": len(data["rows"])}))

asyncio.run(main())
