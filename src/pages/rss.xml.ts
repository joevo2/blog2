import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";

function xml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export const GET: APIRoute = async ({ url }) => {
  const { entries } = await getEmDashCollection("posts", {
    orderBy: { original_date: "desc", published_at: "desc" },
    limit: 20,
  });
  const origin = xml(url.origin);
  const items = entries.map(({ id, data }) => {
    const postUrl = origin + "/posts/" + encodeURIComponent(id);
    const date = data.original_date ? new Date(data.original_date) : data.publishedAt;
    return `<item><title>${xml(data.title)}</title><link>${postUrl}</link><guid>${postUrl}</guid>${date ? `<pubDate>${date.toUTCString()}</pubDate>` : ""}<description>${xml(data.excerpt ?? "")}</description></item>`;
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Joel Yek</title><link>${origin}/</link><description>Web and mobile development, talks, and workshops.</description>${items.join("")}</channel></rss>`, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
