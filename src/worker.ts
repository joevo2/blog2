import handler, {
  createScheduledHandler,
  EmDashRoom,
  EmDashRoomSite,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

export { EmDashRoom, EmDashRoomSite, PluginBridge };

export default {
  ...handler,
  async fetch(request, env, context) {
    const { BLOG2_SETUP_PASSWORD: password } = env as { BLOG2_SETUP_PASSWORD?: string };
    if (!import.meta.env.DEV) {
      let path: string;
      try {
        path = decodeURIComponent(new URL(request.url).pathname).replace(/\/+/g, "/");
      } catch {
        return new Response("Invalid URL.", { status: 400 });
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
        return new Response("Initial setup is closed.", { status: 403 });
      }
    }
    return handler.fetch(request, env, context);
  },
  scheduled: createScheduledHandler(),
} satisfies typeof handler & { scheduled: ReturnType<typeof createScheduledHandler> };
