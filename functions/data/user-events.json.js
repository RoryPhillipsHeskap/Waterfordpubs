// Serves the gigs people have added through the site: only the ones that were confirmed by email and passed the check.
import { publicGigs } from "../../lib/guard.js";

export async function onRequestGet({ request, env }) {
  const events = await publicGigs(env, request);
  return new Response(JSON.stringify({ events }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
  });
}
