// Renders the daily Instagram image from this repo's own data, without needing the live site.
// Usage: node tools/render-instagram.mjs [out.jpg] [YYYY-MM-DD]
//        node tools/render-instagram.mjs --feed     (prints the next 14 days of listings as JSON, for writing the caption)
// Needs google-chrome and python3 with Pillow (both present in Claude's cloud workspace).
import http from "http";
import fs from "fs";
import path from "path";
import { execFile, execFileSync } from "child_process";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (process.argv[2] === "--feed") {
  const f = await import(path.join(root, "functions/feed/[name].js"));
  const A = { fetch: async (u) => { let p = new URL(u).pathname; if (p === "/") p = "/index.html"; return new Response(fs.readFileSync(path.join(root, p))); } };
  const r = await f.onRequestGet({ request: new Request("http://localhost/feed/week.json"), env: { ASSETS: A }, params: { name: "week.json" } });
  console.log(await r.text());
  process.exit(0);
}
const out = path.resolve(process.argv[2] || path.join(root, "social/out/instagram-today.jpg"));
const day = process.argv[3] || "";
const feed = await import(path.join(root, "functions/feed/[name].js"));
const ASSETS = { fetch: async (u) => { let p = new URL(u).pathname; if (p === "/") p = "/index.html"; return new Response(fs.readFileSync(path.join(root, p))); } };
const TYPES = { ".html": "text/html", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json" };

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  try {
    if (u.pathname.startsWith("/feed/")) {
      const r = await feed.onRequestGet({ request: new Request(u), env: { ASSETS }, params: { name: u.pathname.slice(6) } });
      res.writeHead(r.status, { "Content-Type": "application/json" });
      return res.end(await r.text());
    }
    const f = path.join(root, decodeURIComponent(u.pathname));
    if (!f.startsWith(root)) throw new Error("bad path");
    const body = fs.readFileSync(f);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    res.end(body);
  } catch (e) { if (!res.headersSent) res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const png = out.replace(/\.jpe?g$/i, "") + ".tmp.png";
fs.mkdirSync(path.dirname(out), { recursive: true });
const url = "http://127.0.0.1:" + port + "/social/tonight.html" + (day ? "?d=" + day : "");
// Chrome must run asynchronously so this process can keep answering its page and feed requests.
await new Promise((resolve, reject) => execFile("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
  "--virtual-time-budget=8000", "--window-size=1080,1350", "--screenshot=" + png, url], { timeout: 90000 }, (err) => (fs.existsSync(png) ? resolve() : reject(err || new Error("no screenshot")))));
server.close();
execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=88,optimize=True)", png, out]);
// Instagram stories are 9:16 and crop a 4:5 picture at both sides, so also save a story copy:
// the whole picture centred on a 1080x1920 background of its own edge colour (<name>-story.jpg).
const story = out.replace(/\.jpe?g$/i, "") + "-story.jpg";
execFileSync("python3", ["-c", "import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGB');w,h=im.size;bg=Image.new('RGB',(1080,1920),im.getpixel((2,h-3)));bg.paste(im,(0,(1920-h)//2));bg.save(sys.argv[2],quality=88,optimize=True)", png, story]);
console.log("Saved " + story);
fs.unlinkSync(png);
console.log("Saved " + out);
