// Local preview server for working on the site. It runs the same route functions Cloudflare Pages runs
// (functions/*.js and lib/render.js) against the files in this folder, so pages look as they will when live.
// Forms are NOT sent anywhere: /api/submit is a stand-in that records what was posted (see /api/_log).
// Usage: node tools/dev-server.mjs [port]
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = +process.argv[2] || 8788;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8" };
const routes = JSON.parse(fs.readFileSync(path.join(root, "_routes.json"), "utf8")).include;
const posted = [];

const ASSETS = { fetch: async (u) => { let p = new URL(u).pathname; if (p === "/") p = "/index.html"; const f = path.join(root, p); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); } };
const load = (rel) => import(pathToFileURL(path.join(root, rel)).href + "?t=" + fs.statSync(path.join(root, rel)).mtimeMs + "-" + fs.statSync(path.join(root, "lib/render.js")).mtimeMs);
const isRoute = (p) => routes.some((r) => (r.endsWith("/*") ? p.startsWith(r.slice(0, -1)) : r === p));

async function viaFunction(u, req) {
  const p = u.pathname, ctx = { request: new Request(u, { method: "GET" }), env: { ASSETS }, params: {} };
  let file = "functions" + (p === "/" ? "/index" : p) + ".js";
  if (p.startsWith("/pub/")) { file = "functions/pub/[slug].js"; ctx.params.slug = decodeURIComponent(p.slice(5)); }
  if (p.startsWith("/feed/")) { file = "functions/feed/[name].js"; ctx.params.name = decodeURIComponent(p.slice(6)); }
  if (!fs.existsSync(path.join(root, file))) return null;
  const mod = await load(file);
  return (mod.onRequestGet || mod.onRequest)(ctx);
}

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://localhost:" + port);
    if (u.pathname === "/api/submit" && req.method === "POST") {
      let body = ""; for await (const c of req) body += c;
      posted.push(JSON.parse(body)); console.log("FORM (not sent anywhere):", body);
      res.writeHead(200, { "Content-Type": "application/json" }); return res.end('{"ok":true}');
    }
    if (u.pathname === "/api/_log") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify(posted)); }
    if (isRoute(u.pathname) && !u.pathname.startsWith("/api/")) {
      const r = await viaFunction(u, req);
      if (r) { res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(Buffer.from(await r.arrayBuffer())); }
    }
    let f = path.join(root, decodeURIComponent(u.pathname));
    if (!f.startsWith(root)) throw new Error("bad path");
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
      if (!u.pathname.endsWith("/")) { res.writeHead(302, { Location: u.pathname + "/" + u.search }); return res.end(); }
      f = path.join(f, "index.html");
    }
    if (!fs.existsSync(f)) { res.writeHead(404, { "Content-Type": TYPES[".html"] }); return res.end(fs.readFileSync(path.join(root, "404.html"))); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(fs.readFileSync(f));
  } catch (e) { console.error(e); res.writeHead(500, { "Content-Type": "text/plain" }); res.end("Error: " + e.message); }
}).listen(port, "127.0.0.1", () => console.log("Preview on http://localhost:" + port));
