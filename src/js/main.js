import * as d3 from 'd3';
import { t, applyI18nToDOM } from './i18n.js';
import { state } from './state.js';
import { buildGenreMap, debounce, slugify, findGenre } from './utils.js';
import { createTree, highlightBranch, clearBranchHighlight, scrollToNode } from './tree.js';
import { showInfoPanel, closeInfoPanel } from './panel.js';
import { createMobileNav, saveAccordionState, restoreAccordionState } from './mobile-nav.js';
import { performSearch, navigateToMatch, setupDesktopSearch } from './search.js';
import { initParticles } from './particles.js';
import { initThemeToggle, initFullscreen, initShuffle } from './theme.js';
import { renderStats } from './stats.js';
import { createTimeline } from './timeline.js';

const STRINGS = {
  en: {
    readMore: 'Read more',
    readLess: 'Read less',
    linkCopied: 'Link copied!',
    copyLinkToClipboard: 'Copy link to clipboard',
    failedToCopy: 'Failed to copy',
    loadError: 'We could not load the genres. Please check your connection and try again.',
    retry: 'Try again'
  },
  es: {
    readMore: 'Leer más',
    readLess: 'Leer menos',
    linkCopied: '¡Enlace copiado!',
    copyLinkToClipboard: 'Copiar enlace al portapapeles',
    failedToCopy: 'Error al copiar',
    loadError: 'No pudimos cargar los géneros. Comprueba tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar'
  }
};

function str(key) {
  const lang = (window.PR_LANG === 'es') ? 'es' : 'en';
  let val = STRINGS[lang][key];
  if (val === undefined) val = STRINGS.en[key];
  return typeof val === 'string' ? val : key;
}

let mobileNavBuilt = false;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isMobileViewport() {
  return window.matchMedia('(max-width: 768px)').matches;
}

function buildMobileNav() {
  if (mobileNavBuilt) return;
  const list = document.getElementById('mobile-genre-list');
  if (!list || !state.allGenreData) return;
  createMobileNav(state.allGenreData, list);
  mobileNavBuilt = true;
  restoreAccordionState();
  const container = document.getElementById('mobile-nav-container');
  if (container) container.classList.add('loaded');
}

async function fetchData() {
  const loadingSpinner = document.getElementById('loading-spinner');
  try {
    if (loadingSpinner) loadingSpinner.classList.remove('hidden');

    const langSuffix = window.PR_LANG && window.PR_LANG !== 'en' ? `.${window.PR_LANG}` : '';
    const fetchUrl = `${state.BASE_PATH}/data/pulseroots.genres${langSuffix}.json`;

    const response = await fetch(fetchUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status} at ${fetchUrl}`);
    }
    const data = await response.json();
    state.allGenreData = data;
    buildGenreMap(data);
    renderStats(data);

    // The tree sizes its margins from measured label widths, so wait for the
    // webfont to load before drawing to avoid measuring the fallback font. Cap
    // the wait so a slow font CDN cannot block the whole visualization.
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise(resolve => setTimeout(resolve, 1200))
        ]);
      } catch (error) {
        console.warn('Fonts did not finish loading before rendering the tree:', error);
      }
    }

    createTree(data);

    // The accordion is only visible on small screens; build it lazily so the
    // full (hundreds of items) list is not rendered on desktop.
    if (isMobileViewport()) buildMobileNav();

    if (loadingSpinner) loadingSpinner.classList.add('hidden');

    const treeBtn = document.getElementById('tree-layout-btn');
    const radialBtn = document.getElementById('radial-layout-btn');
    const timelineBtn = document.getElementById('timeline-layout-btn');

    function setLayout(layout) {
      if (state.currentLayout === layout) return;
      state.currentLayout = layout;
      [treeBtn, radialBtn, timelineBtn].forEach(btn => {
        if (!btn) return;
        const isActive = btn.id === `${layout}-layout-btn`;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

      const container = document.getElementById('visualization-container');
      const timelineIntro = document.getElementById('timeline-intro');
      if (timelineIntro) timelineIntro.hidden = layout !== 'timeline';
      container.classList.add('switching');
      setTimeout(() => {
        if (layout === 'timeline') {
          createTimeline();
        } else {
          createTree(state.allGenreData);
        }
        container.classList.remove('switching');
      }, 250);
    }

    if (treeBtn) treeBtn.addEventListener('click', () => setLayout('vertical'));
    if (radialBtn) radialBtn.addEventListener('click', () => setLayout('radial'));
    if (timelineBtn) timelineBtn.addEventListener('click', () => setLayout('timeline'));

    const expandAllBtn = document.getElementById('expand-all-btn');
    const collapseAllBtn = document.getElementById('collapse-all-btn');

    if (expandAllBtn && collapseAllBtn) {
      expandAllBtn.addEventListener('click', () => {
        document.querySelectorAll('#mobile-genre-list .genre-item[aria-expanded]').forEach(item => {
          item.setAttribute('aria-expanded', 'true');
          const subList = document.getElementById(item.getAttribute('aria-controls'));
          if (subList) {
            subList.classList.add('expanded');
            subList.inert = false;
          }
        });
        saveAccordionState();
      });

      collapseAllBtn.addEventListener('click', () => {
        document.querySelectorAll('#mobile-genre-list .genre-item[aria-expanded]').forEach(item => {
          item.setAttribute('aria-expanded', 'false');
          const subList = document.getElementById(item.getAttribute('aria-controls'));
          if (subList) {
            subList.classList.remove('expanded');
            subList.inert = true;
          }
        });
        saveAccordionState();
      });
    }

    const debouncedCreateTree = debounce(() => {
      if (state.currentLayout === 'timeline') {
        createTimeline();
      } else {
        createTree(data);
      }
    }, 250);
    window.addEventListener('resize', debouncedCreateTree);

    handleUrl();
  } catch (error) {
    console.error('Error obtaining data:', error);
    if (loadingSpinner) {
      loadingSpinner.classList.remove('hidden');
      loadingSpinner.classList.add('error');
      loadingSpinner.innerHTML = `
        <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
        <p class="loading-error-msg">${str('loadError')}</p>
        <button type="button" id="retry-load-btn" class="retry-btn">${str('retry')}</button>
      `;
      const retryBtn = document.getElementById('retry-load-btn');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          loadingSpinner.classList.remove('error');
          loadingSpinner.classList.add('hidden');
          loadingSpinner.replaceChildren();
          fetchData();
        });
      }
    }
  }
}

function handleUrl() {
  let genreIdentifier = null;
  let initialRoute = false;
  const infoPanel = document.getElementById('info-panel');

  if (window.PR_GENRE_TO_LOAD) {
    genreIdentifier = window.PR_GENRE_TO_LOAD;
    window.PR_GENRE_TO_LOAD = null;
    // The page was rendered by the server for this URL: its title, canonical and
    // Open Graph tags are already correct, so the panel must not rewrite them.
    initialRoute = true;
  } else if (window.location.pathname.includes('/genres/')) {
    const genresIndex = window.location.pathname.indexOf('/genres/');
    const pathAfterGenres = window.location.pathname.substring(genresIndex + '/genres/'.length);
    const slug = pathAfterGenres.replace('.html', '');
    genreIdentifier = slug;
  } else if (window.location.hash) {
    const hash = decodeURIComponent(window.location.hash.substring(1));
    const pathSegments = hash.split('/');
    genreIdentifier = pathSegments[pathSegments.length - 1].replace(/-/g, ' ');
  }

  if (genreIdentifier) {
    const targetGenre = findGenre(genreIdentifier);
    if (targetGenre) {
      const entry = state.genreMap.get(targetGenre.name || targetGenre.style);
      if (entry) {
        let current = entry;
        while (current.parent) {
          const parentEntry = state.genreMap.get(current.parent.name || current.parent.style);
          if (!parentEntry) break;
          current = parentEntry;
        }
        const topLevelAncestor = current.data;
        const accentColor = state.colorScale(topLevelAncestor.name || topLevelAncestor.style);
        showInfoPanel(targetGenre, accentColor, { syncUrl: !initialRoute });

        if (state.treeRoot) {
          const genreName = targetGenre.name || targetGenre.style;
          const d3Node = state.treeRoot.descendants().find(d => d.data.name === genreName && d.depth > 0);
          if (d3Node) {
            const nodeElements = d3.selectAll('.node').filter(n => n === d3Node);
            if (!nodeElements.empty()) {
              const element = nodeElements.node();
              state.activeSelectedNode = d3Node;
              highlightBranch(element, d3Node);
              scrollToNode(d3Node);
            }
          }
        }
      }
    }
  } else {
    if (infoPanel.open) {
      closeInfoPanel();
    }
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const lang = window.PR_LANG || 'en';
  try {
    const [enResp, langResp] = await Promise.all([
      fetch(`${state.BASE_PATH}/data/i18n/en.json`),
      lang !== 'en' ? fetch(`${state.BASE_PATH}/data/i18n/${lang}.json`) : Promise.resolve(null)
    ]);
    window.PR_I18N_FALLBACK = await enResp.json();
    window.PR_I18N = langResp ? await langResp.json() : window.PR_I18N_FALLBACK;
  } catch (e) {
    console.warn('Failed to load i18n files:', e);
    window.PR_I18N = {};
    window.PR_I18N_FALLBACK = {};
  }

  applyI18nToDOM();
  fetchData();

  // Build the mobile accordion if the viewport grows/shrinks into the mobile
  // breakpoint (it may not have been built on first load).
  const mobileMq = window.matchMedia('(max-width: 768px)');
  mobileMq.addEventListener('change', (e) => {
    if (e.matches) buildMobileNav();
  });

  // Highlight the current language.
  const langBtns = document.querySelectorAll('.lang-btn');
  const currentLang = window.PR_LANG || 'en';
  langBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  const mobileSearchInput = document.getElementById('mobile-search-input');
  const mobileClearButton = document.getElementById('mobile-clear-button');
  if (mobileSearchInput) {
    const debouncedMobileSearch = debounce((term) => performSearch(term), 300);
    mobileSearchInput.addEventListener('input', (e) => {
      const term = e.target.value;
      debouncedMobileSearch(term);
      mobileClearButton.classList.toggle('hidden', !term);
    });
    mobileSearchInput.addEventListener('keydown', (e) => {
      // Don't swallow the Enter that confirms an IME composition.
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) e.preventDefault();
    });
  }

  if (mobileClearButton) {
    mobileClearButton.addEventListener('click', () => {
      mobileSearchInput.value = '';
      performSearch('');
      mobileClearButton.classList.add('hidden');
      mobileSearchInput.focus();
    });
  }

  window.addEventListener('popstate', () => {
    handleUrl();
  });

  const mobileNavContainer = document.getElementById('mobile-genre-list');
  if (!mobileNavContainer) return;
  mobileNavContainer.addEventListener('click', (event) => {
    const target = event.target;
    const itemElement = target.closest('.genre-item');
    if (!itemElement) return;

    const action = target.dataset.action || itemElement.dataset.action;
    let itemData;
    try {
      itemData = JSON.parse(itemElement.dataset.itemData);
    } catch {
      return;
    }
    const accentColor = itemElement.style.getPropertyValue('--genre-color');

    switch (action) {
      case 'toggle': {
        const subListId = itemElement.getAttribute('aria-controls');
        if (subListId) {
          const subList = document.getElementById(subListId);
          const isExpanded = subList.classList.toggle('expanded');
          subList.inert = !isExpanded;
          itemElement.setAttribute('aria-expanded', isExpanded);
          saveAccordionState();
        }
        break;
      }
      case 'info':
        event.stopPropagation();
        showInfoPanel(itemData, accentColor);
        break;
      case 'wiki':
        event.stopPropagation();
        break;
    }
  });

  setupDesktopSearch();

  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const infoBox = document.getElementById('tooltip');
  if (infoBox) {
    const readMoreBtn = document.createElement('button');
    readMoreBtn.textContent = str('readMore');
    readMoreBtn.className = 'read-more-btn';

    infoBox.appendChild(readMoreBtn);

    readMoreBtn.addEventListener('click', () => {
      const isExpanded = infoBox.classList.toggle('is-expanded');
      readMoreBtn.textContent = isExpanded ? str('readLess') : str('readMore');
    });
  }

  const copyBtn = document.getElementById('copy-link-btn');
  if (copyBtn) {
    const originalIconClass = 'bi-clipboard';
    const successIconClass = 'bi-clipboard-check-fill';

    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(window.location.href).then(() => {
        const icon = copyBtn.querySelector('i');
        icon.classList.remove(originalIconClass);
        icon.classList.add(successIconClass);
        copyBtn.setAttribute('aria-label', str('linkCopied'));

        setTimeout(() => {
          icon.classList.remove(successIconClass);
          icon.classList.add(originalIconClass);
          copyBtn.setAttribute('aria-label', str('copyLinkToClipboard'));
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy link: ', err);
        copyBtn.setAttribute('aria-label', str('failedToCopy'));
      });
    });
  }

  const backToTopBtn = document.getElementById('back-to-top-btn');

  if (backToTopBtn) {
    // A one-pixel sentinel at the top of the page replaces the scroll listener:
    // the observer fires only when the button actually has to appear.
    const sentinel = document.getElementById('scroll-sentinel');
    if (sentinel && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        backToTopBtn.classList.toggle('is-visible', !entry.isIntersecting);
      }, { rootMargin: '300px 0px 0px 0px' });
      observer.observe(sentinel);
    } else {
      backToTopBtn.classList.add('is-visible');
    }

    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    });
  }

  initFullscreen();

  const headerShareBtn = document.getElementById('header-share-btn');
  const sharePopover = document.getElementById('share-popover');
  if (headerShareBtn && sharePopover) {
    function updateShareLinks() {
      const url = encodeURIComponent(window.location.href);
      const title = encodeURIComponent(document.title || 'PulseRoots: Electronic Music Styles Tree');
      const text = encodeURIComponent('Explore the evolution of electronic music with PulseRoots!');
      const links = sharePopover.querySelectorAll('a.share-popover-btn');
      if (links[0]) links[0].href = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
      if (links[1]) links[1].href = `https://x.com/intent/tweet?url=${url}&text=${text}`;
      if (links[2]) links[2].href = `https://www.reddit.com/submit?url=${url}&title=${title}`;
    }

    // Popover gives us light dismiss, Esc and the top layer for free.
    sharePopover.addEventListener('beforetoggle', (event) => {
      if (event.newState === 'open') updateShareLinks();
    });

    // Position fallback for browsers without CSS anchor positioning: pin the
    // popover under the button, right-aligned, once it has been shown.
    if (!CSS.supports('position-anchor', '--share-btn')) {
      sharePopover.addEventListener('toggle', (event) => {
        if (event.newState !== 'open') return;
        const rect = headerShareBtn.getBoundingClientRect();
        sharePopover.style.position = 'fixed';
        sharePopover.style.top = `${rect.bottom + 8}px`;
        sharePopover.style.left = `${Math.max(8, rect.right - sharePopover.offsetWidth)}px`;
      });
    }

    const popoverCopyBtn = document.getElementById('share-popover-copy');
    if (popoverCopyBtn) {
      const popoverCopyIcon = popoverCopyBtn.querySelector('i');
      popoverCopyBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(window.location.href);
          const originalIcon = popoverCopyIcon.className;
          popoverCopyIcon.className = 'bi bi-check-lg';
          popoverCopyBtn.classList.add('success');
          setTimeout(() => {
            popoverCopyIcon.className = originalIcon;
            popoverCopyBtn.classList.remove('success');
          }, 2000);
        } catch (err) {
          console.error('Failed to copy link:', err);
        }
      });
    }
  }

  initThemeToggle();

  const progressBar = document.getElementById('scroll-progress-bar');
  // The CSS scroll-driven animation does the work where supported; only run the
  // scroll listener fallback when it is not.
  if (progressBar && !CSS.supports('animation-timeline', 'scroll()')) {
    let progressFrame = null;
    const updateProgress = () => {
      progressFrame = null;
      const scrolled = window.scrollY;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const ratio = height > 0 ? Math.min(scrolled / height, 1) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', () => {
      if (progressFrame === null) progressFrame = requestAnimationFrame(updateProgress);
    }, { passive: true });
    updateProgress();
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }
  });

  initShuffle();

  function createRipple(e) {
    if (prefersReducedMotion()) return;
    const btn = e.currentTarget;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  document.querySelectorAll('#clear-button, #shuffle-button, #fullscreen-btn, #header-share-btn, #theme-toggle-btn, #header-contact-btn, .layout-btn, .lang-btn, #back-to-top-btn, .share-popover-btn').forEach(btn => {
    btn.addEventListener('click', createRipple);
  });

  const historyBanner = document.getElementById('history-banner');
  const historyFactSpan = document.getElementById('history-fact');
  historyFactSpan.style.opacity = '1';

  async function fetchHistoryFacts(retries = 2) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
    const langSuffix = window.PR_LANG && window.PR_LANG !== 'en' ? `.${window.PR_LANG}` : '';
        const response = await fetch(`${state.BASE_PATH}/data/music_history${langSuffix}.json`);
        const facts = await response.json();
        return facts;
      } catch (error) {
        console.error('Error fetching music history facts:', error);
        if (attempt < retries) {
          await new Promise(r => setTimeout(r, 2000));
        }
      }
    }
    return [];
  }

  function displayFact(fact) {
    const strong = document.createElement('strong');
    strong.textContent = `${fact.date}:`;
    historyFactSpan.replaceChildren(strong, document.createTextNode(` ${fact.fact}`));
    historyBanner.style.display = 'block';
    historyFactSpan.style.opacity = '1';
    historyFactSpan.style.transform = 'translateY(0)';
  }

  async function startHistoryBanner() {
    const facts = await fetchHistoryFacts();
    if (facts.length === 0) {
      historyBanner.style.display = 'none';
      return;
    }
    // One fact per visit instead of a 10 s loop: no auto-updating content
    // (WCAG 2.2.2), no timer running in a background tab and no innerHTML.
    displayFact(facts[Math.floor(Math.random() * facts.length)]);
  }

  startHistoryBanner();

  if (window.innerWidth > 1024) {
    initParticles();
  }
});
