# Joel Yek’s blog

The site uses Astro and EmDash with Cloudflare Workers and D1. The original Markdown and media are the migration source. EmDash serves published entries from D1 after setup. Existing media is served from Worker assets in `public/media`. CMS media uploads require a storage binding.

## Local development

Run `npm ci` and `npm run dev`. Open `/_emdash/admin` and include seed content during setup. The import preserves original dates, draft status, categories, tags, and links.

## Cloudflare

The Worker and D1 database are both named `blog2`. The public custom domain is `beta.joevo2.com`. The `workers.dev` address is also enabled for existing EmDash passkeys. Run `npm run deploy` with Wrangler authenticated. For a new database, restrict access to EmDash during initial setup and include the seed content. Subsequent builds regenerate the seed without overwriting entries in an initialized database.

For initial setup, supply `BLOG2_SETUP_PASSWORD` as a temporary Worker secret through Wrangler's `--secrets-file` option. Use the username `blog2` and the temporary password on the admin page. Remove the temporary secret once the administrator has registered.

## Comment moderation

EmDash enables threaded guest discussions on posts through the seed. For an initialized database, enable comments on the **Posts** content type in EmDash Admin. Set moderation to **All comments require approval**, turn off **Auto-approve authenticated users**, and set **Close comments after (days)** to **90**. EmDash 1.6.0 supports enabling comments in the seed, but stores moderation and expiration settings separately in the collection. Review submissions under **Comments** in EmDash Admin.

### Optional comment email alerts

Alerts are off by default. To enable them in a future deployment, configure a Cloudflare Email Sending binding named `COMMENT_EMAIL` restricted to the verified recipient. Supply `BLOG2_COMMENT_EMAIL_ENABLED=true`, `BLOG2_COMMENT_EMAIL_FROM`, `BLOG2_COMMENT_EMAIL_TO`, and `BLOG2_COMMENT_EMAIL_ADMIN_URL` as Worker environment variables. The sender must belong to an onboarded sending domain. Alerts contain the post title and moderation link.
