// Runs in front of every page and form.
// 1. Sends visitors on the old waterfordpubs.pages.dev address to the real domain (preview builds are left alone).
// 2. Adds the standard browser security settings to everything the site serves.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com https://www.google.com",
  "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join("; ");

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === "waterfordpubs.pages.dev" && !url.pathname.startsWith("/api/")) {
    return Response.redirect("https://waterfordpubs.ie" + url.pathname + url.search, 301);
  }
  const res = await context.next();
  const out = new Response(res.body, res);
  out.headers.set("X-Content-Type-Options", "nosniff");
  out.headers.set("X-Frame-Options", "DENY");
  out.headers.set("Referrer-Policy", out.headers.get("Referrer-Policy") || "strict-origin-when-cross-origin");
  out.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self), payment=()");
  out.headers.set("Strict-Transport-Security", "max-age=31536000");
  if ((out.headers.get("Content-Type") || "").indexOf("text/html") === 0) out.headers.set("Content-Security-Policy", CSP);
  return out;
}
