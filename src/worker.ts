import {
  EmDashRoom,
  EmDashRoomSite,
  EmDashWorker,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

export { EmDashRoom, EmDashRoomSite, PluginBridge };

export default class BlogWorker extends EmDashWorker {
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const { BLOG2_SETUP_PASSWORD: password } = this.env as { BLOG2_SETUP_PASSWORD?: string };
    if (!import.meta.env.DEV) {
      let path: string;
      try {
        path = decodeURIComponent(url.pathname).replace(/\/+/g, "/");
      } catch {
        return new Response("Invalid URL.", { status: 400, headers: { "Cache-Control": "no-store" } });
      }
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
