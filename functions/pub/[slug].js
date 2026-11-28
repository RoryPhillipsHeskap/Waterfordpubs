import { renderPage } from "../../lib/render.js";
export const onRequestGet = (context) => renderPage(context, { type: "pub", slug: String(context.params.slug || "").toLowerCase() });
