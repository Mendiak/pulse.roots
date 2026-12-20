import * as d3 from 'd3';
import { state } from './state.js';

const THEME_META_COLORS = { light: '#f5f5f0', dark: '#080808' };

function root() {
  return document.documentElement;
}

function isLightTheme() {
  return root().classList.contains('light-mode');
}

function cssVar(name, fallback) {
  const value = getComputedStyle(root()).getPropertyValue(name).trim();
  return value || fallback;
}

function syncChrome(light) {
  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', light ? THEME_META_COLORS.light : THEME_META_COLORS.dark);
}

function syncColorScheme(stored) {
  const meta = document.getElementById('meta-color-scheme');
  if (meta) meta.setAttribute('content', stored ?? 'light dark');
}

export function initThemeToggle() {
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  if (!themeToggleBtn) return;

  const themeIcon = themeToggleBtn.querySelector('i');
  const media = window.matchMedia('(prefers-color-scheme: light)');

  function applyTheme(light, persist) {
    root().classList.toggle('light-mode', light);
    if (persist) {
      // Returning to the system default removes the override instead of pinning it.
      const stored = light === media.matches ? null : (light ? 'light' : 'dark');
      try {
        if (stored === null) localStorage.removeItem('theme');
        else localStorage.setItem('theme', stored);
      } catch {
        /* Storage can be blocked; the visual toggle still works. */
      }
      syncColorScheme(stored);
    }

    themeIcon.classList.replace(light ? 'bi-moon' : 'bi-sun', light ? 'bi-sun' : 'bi-moon');
    themeToggleBtn.setAttribute('aria-label', light ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    themeToggleBtn.setAttribute('aria-pressed', light ? 'true' : 'false');

    syncChrome(light);
    recolorLinks();
    refreshTimeline();
  }

  // The timeline draws its own SVG text with colours read at render time.
  function refreshTimeline() {
    if (state.currentLayout !== 'timeline') return;
    import('./timeline.js').then(({ createTimeline }) => createTimeline());
  }

  // Keep the icon, aria state and browser chrome in sync with the theme the
  // head script already resolved (stored preference or system setting).
  applyTheme(isLightTheme(), false);

  themeToggleBtn.addEventListener('click', () => {
    applyTheme(!isLightTheme(), true);
  });

  // If the visitor never chose a theme, follow the OS while the page is open.
  media.addEventListener('change', (event) => {
    let stored = null;
    try {
      stored = localStorage.getItem('theme');
    } catch {
      /* ignore */
    }
    if (stored) return;
    const light = event.matches;
    root().classList.toggle('light-mode', light);
    themeIcon.classList.replace(light ? 'bi-moon' : 'bi-sun', light ? 'bi-sun' : 'bi-moon');
    themeToggleBtn.setAttribute('aria-label', light ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    themeToggleBtn.setAttribute('aria-pressed', light ? 'true' : 'false');
    syncChrome(light);
    recolorLinks();
    refreshTimeline();
  });

  // Stay in sync when another tab changes the stored override.
  window.addEventListener('storage', (event) => {
    if (event.key !== 'theme') return;
    const stored = event.newValue;
    syncColorScheme(stored === 'light' || stored === 'dark' ? stored : null);
    const light = stored === 'light' || (stored !== 'dark' && media.matches);
    applyTheme(light, false);
  });
}

function recolorLinks() {
  const muted = cssVar('--viz-link', 'rgba(255, 255, 255, 0.15)');

  d3.selectAll('.link').style('stroke', function (d) {
    if (!d || !d.target) return muted;
    const topLevelAncestor = d.target.ancestors().find(ancestor => ancestor.depth === 1);
    return topLevelAncestor ? state.colorScale(topLevelAncestor.data.name) : muted;
  });
}

export function initFullscreen() {
  const fullscreenBtn = document.getElementById('fullscreen-btn');

  if (fullscreenBtn && document.fullscreenEnabled) {
    const fullscreenIcon = fullscreenBtn.querySelector('i');

    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
          console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
        });
      } else {
        document.exitFullscreen();
      }
    });

    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement) {
        fullscreenIcon.classList.replace('bi-fullscreen', 'bi-fullscreen-exit');
        fullscreenBtn.setAttribute('aria-label', 'Exit Fullscreen');
      } else {
        fullscreenIcon.classList.replace('bi-fullscreen-exit', 'bi-fullscreen');
        fullscreenBtn.setAttribute('aria-label', 'Enter Fullscreen');
      }
    });
  } else if (fullscreenBtn) {
    fullscreenBtn.style.display = 'none';
  }
}

export function initShuffle() {
  const shuffleBtn = document.getElementById('shuffle-button');
  if (!shuffleBtn) return;

  shuffleBtn.addEventListener('click', async () => {
    const allNodes = d3.selectAll('.clickable-node').data();

    if (allNodes.length > 0) {
      const randomNode = allNodes[Math.floor(Math.random() * allNodes.length)];

      const nodeSelection = d3.selectAll('.clickable-node')
        .filter(d => d === randomNode);

      const nodeColor = nodeSelection.select('circle').style('fill');
      const { showInfoPanel } = await import('./panel.js');
      showInfoPanel(randomNode.data, nodeColor);

      const nodeElement = nodeSelection.node();
      if (nodeElement) {
        const { highlightBranch } = await import('./tree.js');
        highlightBranch(nodeElement, randomNode);
      }
    }
  });
}
