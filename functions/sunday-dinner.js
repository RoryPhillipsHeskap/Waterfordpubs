import { renderPage } from "../lib/render.js";
export const onRequestGet = (context) => renderPage(context, { type: "mood", slug: "sunday-dinner" });
