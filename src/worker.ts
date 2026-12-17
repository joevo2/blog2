import {
  EmDashRoom,
  EmDashRoomSite,
  EmDashWorker,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

import { livePostRevision } from "./lib/static-articles";

export { EmDashRoom, EmDashRoomSite, PluginBridge };

export default class BlogWorker extends EmDashWorker {
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const bindings = this.env as { ASSETS?: Fetcher; DB?: D1Database; BLOG2_STATIC_ARTICLES?: string };
    let path: string;
    try {
      path = decodeURIComponent(url.pathname).replace(/\/+/g, "/");
    } catch {
      return new Response("Invalid URL.", { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    if (path === "/blog2-static-internal" || path.startsWith("/blog2-static-internal/")) {
      return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const article = /^\/posts\/([A-Za-z0-9][A-Za-z0-9._~-]*)\/?$/.exec(url.pathname);
    if (bindings.BLOG2_STATIC_ARTICLES === "1" && bindings.ASSETS && bindings.DB && article &&
        (request.method === "GET" || request.method === "HEAD") && !url.search &&
        !request.headers.has("Authorization") && !request.headers.has("Cookie")) {
      try {
        const revision = await livePostRevision(bindings.DB, article[1]);
        if (revision) {
          const target = new URL(`/blog2-static-internal/${revision}/${article[1]}/`, url);
          const asset = await bindings.ASSETS.fetch(new Request(target, {
            method: request.method,
            headers: request.headers,
          }));
          if (asset.status === 200 || asset.status === 304) {
            const result = new Response(asset.body, asset);
            result.headers.set("X-Blog-Render", "static");
            // Never serve a stale snapshot from an intermediary after unpublish.
            result.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
            result.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
            result.headers.set("CDN-Cache-Control", "no-store");
            return result;
          }
          await asset.body?.cancel();
        }
      } catch {
        // Database/asset lookup or a schema upgrade must not serve a stale snapshot.
      }
    }

    const { BLOG2_SETUP_PASSWORD: password } = this.env as { BLOG2_SETUP_PASSWORD?: string };
    if (!import.meta.env.DEV) {
      if (password && /^\/_emdash(?:\/|$)/.test(path) && request.headers.get("Authorization") !== "Basic " + btoa("blog2:" + password)) {
        return new Response("Sign in to finish EmDash setup.", {
          status: 401,
          headers: {
            "WWW-Authenticate": 'Basic realm="blog2 setup", charset="UTF-8"',
            "Cache-Control": "no-store",
          },
        });
      }
      if (!password && /^\/_emdash\/api\/setup(?:\/|$)/.test(path) && request.method !== "GET") {
        return new Response("Initial setup is closed.", { status: 403, headers: { "Cache-Control": "no-store" } });
      }
    }

    const response = await super.fetch(request);
    if (path === "/_server-islands/ArticleDiscussion") {
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "private, no-store");
      headers.set("CDN-Cache-Control", "no-store");
      headers.set("Cloudflare-CDN-Cache-Control", "no-store");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    const isPublicPage = url.pathname === "/" || url.pathname === "/blog" || url.pathname === "/blog/";
    if (!isPublicPage || response.status < 200) return response;

    // Never store preview/edit links, authenticated responses, or error/redirect HTML.
    const anonymous = (request.method === "GET" || request.method === "HEAD") &&
      !url.search && !request.headers.has("Authorization") && !request.headers.has("Cookie");
    if (anonymous && response.status === 200 &&
        response.headers.get("Content-Type")?.includes("text/html") &&
        !response.headers.has("Set-Cookie")) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set("Cloudflare-CDN-Cache-Control", "no-store");
    headers.set("CDN-Cache-Control", "no-store");
    headers.set("Cache-Control", "private, no-store");
    headers.delete("Cache-Tag");
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
}
