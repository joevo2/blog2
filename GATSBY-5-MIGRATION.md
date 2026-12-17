# Gatsby 5 staging upgrade

The local production build passed on Node 24.24.0 with Gatsby 5.16.1, React 18 and Yarn 1.22.22. The build uses current Gatsby query syntax, Dart Sass and Decap CMS, with the existing Git Gateway configuration. Netlify production settings and the Cloudflare beta were not changed.

Generated homepage, blog, sample article, CSS and editor entry point were checked; 12 existing RSS GUIDs and all 45 sitemap URLs were preserved. This does not verify live editor sign-in, publishing, or service-worker upgrades in a browser.

The npm registry advisory scan of installed packages, deduplicated by advisory URL, went from 334 to 143 records (17 critical, 67 high, 47 moderate, 12 low remaining). It includes the development and build toolchain. It does not establish that affected versions or code paths are exposed on the static site. Review browser-delivered editor dependencies and move obsolete test/build tooling forward before treating the branch as production-ready.
