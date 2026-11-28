import { renderPage } from "../lib/render.js";
export const onRequestGet = (context) => renderPage(context, { type: "night", slug: "this-weekend" });
