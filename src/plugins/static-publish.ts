import { definePlugin } from "emdash";

async function requestBuild(collection: string) {
  if (collection !== "posts") return;
  const { env, waitUntil } = await import("cloudflare:workers");
  const { BLOG2_STATIC_ARTICLES, BLOG2_STATIC_DEPLOY_HOOK } = env as {
    BLOG2_STATIC_ARTICLES?: string;
    BLOG2_STATIC_DEPLOY_HOOK?: string;
  };
  if (BLOG2_STATIC_ARTICLES !== "1" || !BLOG2_STATIC_DEPLOY_HOOK) return;
  let url: URL;
  try {
    url = new URL(BLOG2_STATIC_DEPLOY_HOOK);
  } catch {
    console.error("Beta rebuild hook is misconfigured.");
    return;
  }
  if (url.origin !== "https://api.cloudflare.com" || url.username || url.password ||
      url.search || url.hash || !/^\/client\/v4\/workers\/builds\/deploy_hooks\/[a-f0-9-]+$/i.test(url.pathname)) {
    console.error("Beta rebuild hook is not a Cloudflare build webhook.");
    return;
  }
  // Keep the hook alive after the CMS responds, and do not leak its URL in logs.
  waitUntil((async () => {
    try {
      const response = await fetch(url, { method: "POST", redirect: "error", signal: AbortSignal.timeout(8000) });
      if (!response.ok) console.error("Static article rebuild was not accepted: HTTP " + response.status);
    } catch {
      console.error("Static article rebuild request failed.");
    }
  })());
}

export function createPlugin() {
  return definePlugin({
    id: "blog2-static-publish",
    version: "1.0.0",
    capabilities: ["content:read"],
    hooks: {
      "content:afterPublish": async ({ collection }) => requestBuild(collection),
      "content:afterUnpublish": async ({ collection }) => requestBuild(collection),
      "content:afterDelete": async ({ collection }) => requestBuild(collection),
      "content:afterRestore": async ({ collection }) => requestBuild(collection),
    },
  });
}
