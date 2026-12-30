import { pagefindIndexConfig } from '../data/content-model.js';
import { getRoutePath, normalizeSearch } from './dom.js';
import { renderEntries } from './route-views.js';

const SEARCH_DELAY_MS = 180;
const MAX_PAGEFIND_RESULTS = 30;
const FILTER_PARAMS = ['collection', 'category', 'series', 'tag'];
let pagefindPromise;

const loadPagefind = () => {
  const { bundlePath } = pagefindIndexConfig;
  pagefindPromise ??= import(/* @vite-ignore */ bundlePath).catch(() => null);
  return pagefindPromise;
};

const matchesFilters = (entry, filters) => FILTER_PARAMS.every((key) => {
  if (!filters[key]) return true;
  return key === 'tag' ? entry.tags?.includes(filters.tag) : entry[key] === filters[key];
});

const searchWithPagefind = async (entriesByPath, filters, query, isCurrent) => {
  const pagefind = await loadPagefind();
  if (!pagefind || !isCurrent()) return [];

  const { results } = await pagefind.search(query, { filters });
  if (!isCurrent()) return [];

  const matches = await Promise.all(results.slice(0, MAX_PAGEFIND_RESULTS).map(async (result) => {
    const data = await result.data();
    const url = new URL(data.url, location.origin);
    const entry = url.origin === location.origin && entriesByPath.get(getRoutePath(url));
    if (!entry || !matchesFilters(entry, filters)) return null;

    return {
      ...entry,
      text: data.excerpt?.replace(/<[^>]+>/g, '') || entry.text,
    };
  }));
  return matches.filter(Boolean);
};

export const initSearch = (routeView, { entries, search }, signal) => {
  const input = routeView.querySelector('[data-route-search]');
  const controls = routeView.querySelector('[data-search-filters]');
  const activeTag = routeView.querySelector('[data-active-tag]');
  const resultCount = routeView.querySelector('[data-search-count]');
  const buttons = [...routeView.querySelectorAll('[data-filter-button]')];
  const selects = [...routeView.querySelectorAll('[data-filter-select]')];
  const entriesByPath = new Map(entries.map((entry) => [
    getRoutePath(new URL(entry.href, location.origin)), entry,
  ]));

  const setActiveButton = (filter, value) => {
    for (const button of buttons) {
      if (button.dataset.filterButton !== filter) continue;
      const isActive = button.dataset.filterValue === value;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    }
    if (filter === 'tag' && activeTag) {
      const selected = buttons.find((button) =>
        button.dataset.filterButton === 'tag' && button.dataset.filterValue === value
      );
      activeTag.textContent = selected ? ` · ${selected.textContent}` : '';
    }
  };

  const params = new URLSearchParams(location.search);
  input.value = params.get('q') || '';
  const collection = params.get('collection');
  const hasCollection = buttons.some((button) =>
    button.dataset.filterButton === 'collection' && button.dataset.filterValue === collection
  );
  setActiveButton('collection', hasCollection ? collection : 'all');
  setActiveButton('tag', params.get('tag'));
  for (const select of selects) select.value = params.get(select.dataset.filterSelect) || '';

  const readFilters = () => {
    const filters = {};
    for (const button of buttons) {
      if (!button.classList.contains('is-active')) continue;
      const { filterButton, filterValue } = button.dataset;
      if (filterButton !== 'collection' || filterValue !== 'all') filters[filterButton] = filterValue;
    }
    for (const select of selects) {
      if (select.value) filters[select.dataset.filterSelect] = select.value;
    }
    return filters;
  };

  const syncFilterUrl = (query, filters) => {
    const url = new URL(location.href);
    for (const key of ['q', ...FILTER_PARAMS]) {
      const value = key === 'q' ? query : filters[key];
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  };

  const renderResults = (results) => {
    const target = routeView.querySelector('[data-route-list], .route-empty');
    if (target) target.outerHTML = renderEntries(results, search.emptyText);
    if (resultCount) resultCount.textContent = `${results.length} 条匹配内容`;
  };

  let searchTimer;
  let requestId = 0;
  const applySearch = ({ syncUrl = false, debounce = false } = {}) => {
    clearTimeout(searchTimer);
    const id = ++requestId;
    const isCurrent = () => !signal.aborted && id === requestId;
    const rawQuery = input.value.trim();
    const query = normalizeSearch(rawQuery);
    const filters = readFilters();
    if (syncUrl) syncFilterUrl(rawQuery, filters);

    const localResults = entries.filter((entry) =>
      matchesFilters(entry, filters) && (!query || entry.searchableText.includes(query))
    );
    renderResults(localResults);
    if (!query) return;

    const refineResults = async () => {
      try {
        const ranked = await searchWithPagefind(entriesByPath, filters, query, isCurrent);
        if (!isCurrent() || !ranked.length) return;

        const results = new Map(ranked.map((entry) => [entry.id, entry]));
        for (const entry of localResults) {
          if (!results.has(entry.id)) results.set(entry.id, entry);
        }
        renderResults([...results.values()]);
      } catch {
        // The local results are already available if an index or fragment fails.
      }
    };

    if (debounce) searchTimer = setTimeout(refineResults, SEARCH_DELAY_MS);
    else void refineResults();
  };

  signal.addEventListener('abort', () => clearTimeout(searchTimer), { once: true });
  controls?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter-button]');
    if (!button) return;

    const { filterButton, filterValue } = button.dataset;
    const clearTag = filterButton === 'tag' && button.classList.contains('is-active');
    setActiveButton(filterButton, clearTag ? '' : filterValue);
    applySearch({ syncUrl: true });
  }, { signal });
  controls?.addEventListener('change', () => applySearch({ syncUrl: true }), { signal });
  input.addEventListener('input', () => applySearch({ syncUrl: true, debounce: true }), { signal });
  applySearch();
};
