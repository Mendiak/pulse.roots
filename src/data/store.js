// Single source of truth for the poster store.
//
// When the poster product is published in Printful (Quick Store or any hosted
// storefront), paste its public URL here. While empty, every poster link falls
// back to the local /posters/ page and its "coming soon" contact notice.
export const POSTER_STORE_URL = '';

export const POSTER_PAGE = {
  en: '/pulse.roots/posters/',
  es: '/pulse.roots/es/posters/',
};

export const POSTER_IMAGE = {
  en: '/pulse.roots/assets/posters/poster-tree-en.jpg',
  es: '/pulse.roots/assets/posters/poster-tree-es.jpg',
};

export const POSTER_THUMB = {
  en: '/pulse.roots/assets/posters/poster-tree-en-thumb.jpg',
  es: '/pulse.roots/assets/posters/poster-tree-es-thumb.jpg',
};

export function posterIsExternal() {
  return /^https?:\/\//.test(POSTER_STORE_URL);
}

/** Store URL when configured; otherwise the local poster landing page. */
export function posterHref(lang = 'en') {
  const locale = lang === 'es' ? 'es' : 'en';
  return POSTER_STORE_URL || POSTER_PAGE[locale];
}
