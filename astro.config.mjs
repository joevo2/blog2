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
  vite: {
    server: {
      fs: {
        // Vite's development file server otherwise exposes the migration sources.
        deny: [
          ".env", ".env.*", ".dev.vars", ".dev.vars.*",
          "*.{crt,pem,key,p12,pfx,cer,der}", ".npmrc", ".yarnrc.yml", "**/.git/**",
          ...["content", "seed", ".wrangler"].map((directory) =>
            fileURLToPath(new URL(`./${directory}/**`, import.meta.url)),
          ),
        ],
      },
    },
  },
  devToolbar: { enabled: false },
});
