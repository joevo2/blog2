import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";

export const GET: APIRoute = async ({ url }) => {
  const { entries } = await getEmDashCollection("posts");
  const paths = ["/", "/blog", "/categories", "/tags", "/pages/contacts", ...entries.map(({ id }) => "/posts/" + encodeURIComponent(id))];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${url.origin}${path}</loc></url>`).join("")}</urlset>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
