'use strict';

exports.createPages = require('./gatsby/create-pages');
exports.onCreateNode = require('./gatsby/on-create-node');

// Keep the existing sitemap endpoint and the original per-page URL spelling.
exports.onPostBuild = async ({ graphql }) => {
  const fs = require('node:fs/promises');
  const path = require('node:path');
  const { url } = require('./config');
  const { data, errors } = await graphql('{ allSitePage { nodes { path } } }');
  if (errors || !data) throw new Error('Could not generate the blog sitemap');
  const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const routes = new Set(data.allSitePage.nodes.map((p) => p.path)
    .filter((p) => p.startsWith('/') && !/^\/(?:404(?:\.html|\/|$)|dev-404-page(?:\/|$)|offline-plugin-app-shell-fallback(?:\/|$)|admin(?:\/|$))/.test(p)));
  const entries = [...routes].sort().map((p) => `<url><loc>${escape(url + p)}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`);
  await fs.writeFile(path.join(__dirname, 'public/sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`);
};
