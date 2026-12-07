/**
 * Publish a plain `/sitemap.xml` next to Astro's sitemap index.
 *
 * `@astrojs/sitemap` always writes `sitemap-index.xml` + `sitemap-0.xml`, even
 * when the site only has a few hundred URLs. Search Console has shown the
 * submitted index stuck in "Pending" for weeks for this property, and a sitemap
 * index that wraps a single small file adds a layer Google has to resolve before
 * it counts anything. The site is far below the 50,000-URL / 50 MB limit, so a
 * single `<urlset>` is all we need.
 *
 * `sitemap-0.xml` is kept untouched (it is what the index points to and what
 * `verify-seo.mjs` validates); `sitemap.xml` is a byte-identical copy that is
 * submitted to Search Console and advertised in robots.txt.
 *
 *   node scripts/single-sitemap.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const source = path.join(DIST, 'sitemap-0.xml');
const target = path.join(DIST, 'sitemap.xml');

if (!fs.existsSync(source)) {
  console.error('dist/sitemap-0.xml not found. Run `astro build` first.');
  process.exit(1);
}

const xml = fs.readFileSync(source, 'utf-8');
if (!/<urlset\b/.test(xml)) {
  console.error('dist/sitemap-0.xml is not a <urlset> document; refusing to copy it.');
  process.exit(1);
}
if (/<sitemapindex\b/.test(xml)) {
  console.error('dist/sitemap-0.xml unexpectedly contains a sitemap index.');
  process.exit(1);
}

fs.writeFileSync(target, xml, 'utf-8');

const urls = (xml.match(/<loc>/g) || []).length;
console.log(`Wrote dist/sitemap.xml (${urls} URLs) from dist/sitemap-0.xml.`);
