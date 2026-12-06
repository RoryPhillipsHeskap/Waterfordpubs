import { renderPage } from "../lib/render.js";
export const onRequestGet = (context) => renderPage(context, { type: "page", slug: "theatre-royal" });
