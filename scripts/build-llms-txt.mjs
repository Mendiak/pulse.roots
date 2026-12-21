/**
 * Generate `dist/llms.txt` from the actual datasets.
 *
 * The file is meant to be read by assistants and agents that summarise or cite
 * the site, so it has to stay true to what is published: family names, how many
 * styles each one holds, the guides that exist and their real update dates. A
 * hand-written copy drifts the moment a genre is published, so it is derived
 * here instead of maintained by hand.
 *
 *   node scripts/build-llms-txt.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { guides } from '../src/data/guides.js';
import { loadGenres, flattenGenres, slugify } from '../src/utils/genres-data.js';

const DIST = path.resolve('dist');
const SITE = 'https://mendiak.github.io/pulse.roots';

if (!fs.existsSync(DIST)) {
  console.error('dist/ not found. Run `astro build` first.');
  process.exit(1);
}

function familyList(lang) {
  return loadGenres(lang)
    .map(family => {
      const name = family.style || family.name;
      if (!name) return null;
      const styles = flattenGenres(family.substyles || [], lang).length + 1;
      return { name, slug: slugify(name), styles };
    })
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));
}

const enFamilies = familyList('en');
const esFamilies = familyList('es');
const totalEn = enFamilies.reduce((sum, family) => sum + family.styles, 0);
const lastUpdated = guides
  .map(guide => guide.updated)
  .sort()
  .at(-1);

const familyLine = (family, lang) =>
  `- [${family.name}](${SITE}/${lang === 'es' ? 'es/' : ''}genres/${family.slug}/) — ${family.styles} styles and substyles`;

const guideLines = guides
  .slice()
  .sort((a, b) => (a.updated < b.updated ? 1 : -1))
  .map(guide => {
    const url = `${SITE}/guides/${guide.slug}/`;
    const summary = guide.en.description.replace(/\s+/g, ' ').trim();
    return `- [${guide.en.h1}](${url}) — ${summary} (updated ${guide.updated})`;
  });

const lines = [
  '# PulseRoots',
  '',
  '> PulseRoots is a hand-curated, bilingual (English/Spanish) map of electronic music. It places every style where it came from: a genre tree rather than an alphabetical list. Each genre page carries a description of the sound and its history, the key artists, an example track, its parent style, its substyles and the styles that share artists with it.',
  '',
  `- Site: ${SITE}/`,
  `- English genres: ${SITE}/genres/`,
  `- Spanish genres: ${SITE}/es/genres/`,
  `- Sitemap: ${SITE}/sitemap.xml`,
  `- Languages: en, es (hreflang pairs on every translated page)`,
  `- Last editorial update: ${lastUpdated}`,
  '',
  '## Start here',
  '',
  '- [Home: interactive genre map](https://mendiak.github.io/pulse.roots/) - the treemap of the ' + enFamilies.length + ' families, with search and an alphabetised index.',
  `- [All electronic music genres](${SITE}/genres/) — ${totalEn} styles and substyles across ${enFamilies.length} families.`,
  ...guideLines,
  `- [A–Z index of every style](${SITE}/sitemap/) — alphabetical and hierarchical listing.`,
  `- [About PulseRoots](${SITE}/about/) — who builds the tree and how it is reviewed.`,
  '',
  `## Families (${enFamilies.length})`,
  '',
  ...enFamilies.map(family => familyLine(family, 'en')),
  '',
  '## En español',
  '',
  `- [Mapa de géneros de música electrónica](${SITE}/es/)`,
  `- [Tipos de música electrónica](${SITE}/es/genres/) — ${totalEn} estilos y subestilos en ${esFamilies.length} familias.`,
  `- [Guía: tipos de música electrónica](${SITE}/es/guides/types-of-electronic-music/)`,
  `- [Historia de la música electrónica](${SITE}/es/guides/electronic-music-history/)`,
  '',
  ...esFamilies.map(family => familyLine(family, 'es')),
  '',
  '## How the site is organised',
  '',
  '- A family is a broad branch; a style is a named scene inside it; a subgenre is a variation of that scene. Pages link in both directions: parent, substyles and related styles.',
  '- Descriptions start from encyclopaedic sources; artists and example tracks are chosen to represent the style, not to rank popularity.',
  '- Genre pages expose MusicGenre and ItemList structured data; guides expose Article data; hub pages expose FAQPage data.',
  '- Code is MIT. Editorial content has its own terms; see CONTENT-LICENSE.md in the repository.',
  '',
];

fs.writeFileSync(path.join(DIST, 'llms.txt'), lines.join('\n'), 'utf-8');
console.log(
  `Wrote dist/llms.txt (${enFamilies.length} families, ${guides.length} guides, ${totalEn} styles).`,
);
