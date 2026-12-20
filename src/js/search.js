import * as d3 from 'd3';
import { state } from './state.js';
import { t } from './i18n.js';
import { debounce } from './utils.js';
import { track } from './analytics.js';

let lastTrackedSearch = null;

function resetMobileList() {
  const mobileListItems = document.querySelectorAll('#mobile-genre-list li');
  mobileListItems.forEach(li => {
    li.style.display = 'block';
    const itemElement = li.querySelector('.genre-item');
    if (!itemElement) return;
    const nameSpan = itemElement.querySelector('.genre-name');
    itemElement.classList.remove('searched-item');
    if (nameSpan) nameSpan.textContent = nameSpan.dataset.originalText;
  });
}

// Highlights the first match with real nodes instead of injecting HTML.
function highlightTerm(element, text, term) {
  const index = text.toLowerCase().indexOf(term);
  if (index === -1) {
    element.textContent = text;
    return;
  }
  const mark = document.createElement('mark');
  mark.className = 'search-highlight';
  mark.textContent = text.slice(index, index + term.length);
  element.replaceChildren(
    document.createTextNode(text.slice(0, index)),
    mark,
    document.createTextNode(text.slice(index + term.length))
  );
}

function filterMobileList(term) {
  const mobileListItems = document.querySelectorAll('#mobile-genre-list li');
  if (!mobileListItems.length) return;

  mobileListItems.forEach(li => {
    const itemElement = li.querySelector('.genre-item');
    const nameSpan = itemElement.querySelector('.genre-name');
    const originalText = nameSpan.dataset.originalText;
    const isMatch = originalText.toLowerCase().includes(term);

    if (isMatch) {
      itemElement.classList.add('searched-item');
      highlightTerm(nameSpan, originalText, term);

      let parent = li.parentElement;
      while (parent && parent.id !== 'mobile-genre-list') {
        if (parent.classList.contains('sub-list')) {
          parent.classList.add('expanded');
          parent.inert = false;
          const controllingButton = document.querySelector(`[aria-controls="${parent.id}"]`);
          if (controllingButton) {
            controllingButton.setAttribute('aria-expanded', 'true');
          }
        }
        parent = parent.parentElement;
      }
    }
  });

  mobileListItems.forEach(li => li.style.display = 'none');
  mobileListItems.forEach(li => {
    const nameSpan = li.querySelector('.genre-name');
    const originalText = nameSpan.dataset.originalText;
    if (originalText.toLowerCase().includes(term)) {
      li.style.display = 'block';
      let parent = li.parentElement;
      while (parent) {
        if (parent.tagName === 'LI') parent.style.display = 'block';
        if (parent.id === 'mobile-genre-list') break;
        parent = parent.parentElement;
      }
    }
  });
}

export function performSearch(searchTerm) {
  const term = searchTerm.toLowerCase();

  const treeNodes = d3.selectAll('.node');
  treeNodes.classed('searched-node', false);
  if (term) {
    treeNodes
      .filter(d => d.data.name.toLowerCase().includes(term))
      .classed('searched-node', true);
  }

  const searchNav = document.getElementById('search-nav');

  if (!term) {
    resetMobileList();
    state.matchedNodes = [];
    state.currentMatchIndex = -1;
    if (searchNav) searchNav.classList.add('hidden');
    d3.selectAll('.node').classed('active-searched-node', false);
    d3.select('#search-highlight-box').remove();
    return;
  }

  filterMobileList(term);

  state.matchedNodes = treeNodes.filter(d => d.data.name.toLowerCase().includes(term)).data();

  if (state.matchedNodes.length > 0) {
    if (searchNav) searchNav.classList.remove('hidden');
    navigateToMatch(0);
  } else {
    if (searchNav) searchNav.classList.add('hidden');
    state.currentMatchIndex = -1;
  }

  // Debounced at 300 ms by the caller, so this fires once per settled query
  // rather than once per keystroke. Mark it as a key event in GA4 to measure
  // whether visitors actually use the tree or only read the page. The guard
  // stops the same term being counted twice when the input handler and the
  // suggestion list both re-run the search.
  if (term.length >= 3 && term !== lastTrackedSearch) {
    lastTrackedSearch = term;
    track('site_search', {
      search_term: term.slice(0, 60),
      results: state.matchedNodes.length,
    });
  }
}

export function navigateToMatch(index) {
  if (state.matchedNodes.length === 0) return;

  if (index < 0) index = state.matchedNodes.length - 1;
  if (index >= state.matchedNodes.length) index = 0;

  state.currentMatchIndex = index;
  const targetData = state.matchedNodes[state.currentMatchIndex];

  const searchCounter = document.getElementById('search-counter');
  if (searchCounter) {
    searchCounter.textContent = t('search.searchNav.counter', {
      current: state.currentMatchIndex + 1,
      total: state.matchedNodes.length
    });
  }

  d3.selectAll('.node')
    .classed('active-searched-node', false)
    .filter(d => d === targetData)
    .classed('active-searched-node', true);

  d3.select('#search-highlight-box').remove();

  const nodeSelection = d3.selectAll('.node').filter(d => d === targetData);
  const textElement = nodeSelection.select('text');

  if (!textElement.empty()) {
    const bbox = textElement.node().getBBox();
    const padding = 6;

    nodeSelection.insert('rect', 'text')
      .attr('id', 'search-highlight-box')
      .attr('class', 'search-highlight-rect')
      .attr('x', bbox.x - padding)
      .attr('y', bbox.y - padding)
      .attr('width', bbox.width + (padding * 2))
      .attr('height', bbox.height + (padding * 2))
      .style('opacity', 0)
      .transition()
      .duration(300)
      .style('opacity', 1);
  }

  scrollToNode(targetData);
}

function scrollToNode(d) {
  const nodeElements = d3.selectAll('.node').filter(n => n === d);
  if (nodeElements.empty()) return;

  const element = nodeElements.node();
  const rect = element.getBoundingClientRect();

  const scrollY = window.pageYOffset + rect.top - (window.innerHeight / 2);

  window.scrollTo({
    top: scrollY,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  });
}

export function setupDesktopSearch() {
  const searchInput = document.getElementById('search-input');
  const suggestionsContainer = document.getElementById('search-suggestions');
  const clearButton = document.getElementById('clear-button');
  let currentFocus = -1;

  const debouncedSearch = debounce((term) => performSearch(term), 300);

  function closeSuggestions() {
    suggestionsContainer.replaceChildren();
    suggestionsContainer.classList.add('hidden');
    searchInput.setAttribute('aria-expanded', 'false');
    searchInput.removeAttribute('aria-activedescendant');
  }

  function updateSuggestions(term) {
    currentFocus = -1;
    if (!term) {
      closeSuggestions();
      return;
    }

    const matches = Array.from(state.genreMap.values())
      .filter(entry => (entry.data.name || entry.data.style).toLowerCase().includes(term.toLowerCase()))
      .slice(0, 10);

    if (matches.length > 0) {
      suggestionsContainer.replaceChildren();
      matches.forEach((match, index) => {
        const name = match.data.name || match.data.style;
        const familyNode = match.parent ? (function getRoot(node) {
          let curr = node;
          while (curr.parent) {
            const parentEntry = state.genreMap.get(curr.parent.name || curr.parent.style);
            if (!parentEntry) break;
            curr = parentEntry;
          }
          return curr.data.name || curr.data.style;
        })(match) : 'Family';

        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.id = `search-suggestion-${index}`;
        div.setAttribute('role', 'option');
        div.setAttribute('aria-selected', 'false');

        const nameSpan = document.createElement('span');
        nameSpan.className = 'suggestion-name';
        nameSpan.textContent = name;
        const familySpan = document.createElement('span');
        familySpan.className = 'suggestion-family';
        familySpan.textContent = familyNode;
        div.append(nameSpan, familySpan);

        div.addEventListener('click', async () => {
          searchInput.value = name;
          closeSuggestions();

          performSearch(name);

          const d3Node = d3.selectAll('.clickable-node').filter(d => (d.data.name || d.data.style) === name).datum();
          if (d3Node) {
            const topLevelAncestor = d3Node.ancestors().find(ancestor => ancestor.depth === 1);
            const color = topLevelAncestor ? state.colorScale(topLevelAncestor.data.name) : '#ff0066';
            const { showInfoPanel } = await import('./panel.js');
            showInfoPanel(d3Node.data, color);
          }
        });
        suggestionsContainer.appendChild(div);
      });
      suggestionsContainer.classList.remove('hidden');
      searchInput.setAttribute('aria-expanded', 'true');
    } else {
      const empty = document.createElement('div');
      empty.className = 'suggestions-empty';
      empty.setAttribute('role', 'option');
      empty.setAttribute('aria-disabled', 'true');
      empty.textContent = t('search.noResults');
      suggestionsContainer.replaceChildren(empty);
      suggestionsContainer.classList.remove('hidden');
      searchInput.setAttribute('aria-expanded', 'true');
    }
  }

  searchInput.addEventListener('input', (e) => {
    const term = e.target.value;
    updateSuggestions(term);
    debouncedSearch(term);
    clearButton.classList.toggle('hidden', !term);
  });

  searchInput.addEventListener('keydown', (event) => {
    const items = suggestionsContainer.getElementsByClassName('suggestion-item');
    if (event.key === 'ArrowDown') {
      currentFocus++;
      addActive(items);
    } else if (event.key === 'ArrowUp') {
      currentFocus--;
      addActive(items);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      // Confirming an IME composition (Japanese, Chinese, Korean, etc.) also
      // fires Enter. keyCode 229 catches Safari's out-of-order composition events.
      if (event.isComposing || event.keyCode === 229) return;
      if (currentFocus > -1) {
        if (items[currentFocus]) items[currentFocus].click();
      } else {
        const term = searchInput.value;
        if (term) {
          if (state.matchedNodes.length > 0 && term.toLowerCase() === state.matchedNodes[0].data.name.toLowerCase().substring(0, term.length)) {
            navigateToMatch(state.currentMatchIndex + 1);
          } else {
            performSearch(term);
          }
          closeSuggestions();
        }
      }
    } else if (event.key === 'Escape') {
      closeSuggestions();
    }
  });

  function addActive(items) {
    if (!items) return;
    if (items.length === 0) return;
    removeActive(items);
    if (currentFocus >= items.length) currentFocus = 0;
    if (currentFocus < 0) currentFocus = (items.length - 1);
    items[currentFocus].classList.add('active');
    items[currentFocus].setAttribute('aria-selected', 'true');
    if (items[currentFocus].id) {
      searchInput.setAttribute('aria-activedescendant', items[currentFocus].id);
    }
    items[currentFocus].scrollIntoView({ block: 'nearest' });
  }

  function removeActive(items) {
    for (let i = 0; i < items.length; i++) {
      items[i].classList.remove('active');
      items[i].setAttribute('aria-selected', 'false');
    }
  }

  clearButton.addEventListener('click', () => {
    searchInput.value = '';
    performSearch('');
    closeSuggestions();
    clearButton.classList.add('hidden');
    state.matchedNodes = [];
    state.currentMatchIndex = -1;
    const searchNav = document.getElementById('search-nav');
    if (searchNav) searchNav.classList.add('hidden');
  });

  const prevBtn = document.getElementById('search-prev');
  const nextBtn = document.getElementById('search-next');

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      navigateToMatch(state.currentMatchIndex - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      navigateToMatch(state.currentMatchIndex + 1);
    });
  }
}
