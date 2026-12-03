import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { d1 } from "@emdash-cms/cloudflare";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";
import { fileURLToPath } from "node:url";

export default defineConfig({
  output: "server",
  adapter: cloudflare({ imageService: "passthrough" }),
  integrations: [
    react(),
    emdash({
      database: d1({ binding: "DB" }),
      plugins: [{
        id: "blog2-comment-email",
        version: "1.0.0",
        format: "native",
        entrypoint: fileURLToPath(new URL("./src/plugins/comment-email.ts", import.meta.url)),
      }],
    }),
  ],
  devToolbar: { enabled: false },
});
