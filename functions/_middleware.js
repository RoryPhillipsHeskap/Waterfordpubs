// Send visitors on the old waterfordpubs.pages.dev address to the real domain.
// Preview builds (something.waterfordpubs.pages.dev) are left alone.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === "waterfordpubs.pages.dev" && !url.pathname.startsWith("/api/")) {
    return Response.redirect("https://waterfordpubs.ie" + url.pathname + url.search, 301);
  }
  return context.next();
}
