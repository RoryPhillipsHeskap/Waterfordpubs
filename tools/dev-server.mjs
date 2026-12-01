// Local preview server for working on the site. Serves the repo's files as they are.
// Usage: node tools/dev-server.mjs [port]
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = +process.argv[2] || 8788;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8" };

http.createServer((req, res) => {
  try {
    const u = new URL(req.url, "http://localhost");
    let f = path.join(root, decodeURIComponent(u.pathname));
    if (!f.startsWith(root)) throw new Error("bad path");
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
      if (!u.pathname.endsWith("/")) { res.writeHead(302, { Location: u.pathname + "/" + u.search }); return res.end(); }
      f = path.join(f, "index.html");
    }
    const body = fs.readFileSync(f);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch (e) { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found"); }
}).listen(port, "127.0.0.1", () => console.log("Preview on http://localhost:" + port));
