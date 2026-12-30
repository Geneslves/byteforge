import { getRoutePath } from './dom.js';
import { renderCollectionRoute, renderDocumentDetail } from './route-views.js';
import { initSearch } from './search.js';

const HOME_TITLE = 'ByteForge - 数字熔炉';

const getDocumentSourcePath = (entry, routeData) => {
  try {
    const source = new URL(entry.sourceHref || '/', location.origin);
    const path = getRoutePath(source);
    if (source.origin === location.origin && Object.hasOwn(routeData, path)) return path;
  } catch {
    // Use the collection route if the source URL is malformed.
  }

  return Object.values(routeData).find((route) => route.collection === entry.collection)?.path || '/archive';
};

const scrollToRouteHash = (routeView, signal) => {
  let id = location.hash.slice(1);
  if (!id) return;

  try {
    id = decodeURIComponent(id);
  } catch {
    // Keep the raw hash if it is not valid percent-encoded text.
  }

  requestAnimationFrame(() => {
    if (signal.aborted) return;
    const target = document.getElementById(id);
    if (target && routeView.contains(target)) target.scrollIntoView({ block: 'nearest' });
  });
};

const setActiveNav = (hub, pathname) => {
  const cursor = hub.querySelector('.nav-cursor');
  const currentPath = getRoutePath(location);

  for (const link of hub.querySelectorAll('.cli-nav a')) {
    const linkPath = getRoutePath(new URL(link.href, location.origin));
    const isActive = linkPath === pathname;
    link.classList.toggle('active', isActive);
    if (linkPath === currentPath) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
    if (isActive && cursor && !link.contains(cursor)) link.appendChild(cursor);
  }
};

export const initRouting = (hub, routeData, { skipKey, documentRoutes = {} }) => {
  const routeView = hub.querySelector('[data-route-view]');
  const directory = hub.querySelector('.home-directory');
  const navEntry = performance.getEntriesByType('navigation')[0];

  if (navEntry?.type === 'back_forward' || sessionStorage.getItem(skipKey) === '1') {
    hub.classList.add('is-route-return');
    sessionStorage.removeItem(skipKey);
  }

  let activeRoute;
  let routeFrame = 0;
  let resetScroll = false;
  let closeTimer;

  const cancelClose = () => {
    if (closeTimer === undefined) return;
    clearTimeout(closeTimer);
    closeTimer = undefined;
    routeView.classList.remove('is-route-closing');
  };

  const renderRoute = () => {
    const pathname = getRoutePath(location);
    const config = routeData[pathname];
    const entry = documentRoutes[pathname];
    const sourcePath = entry && getDocumentSourcePath(entry, routeData);
    const isContentRoute = Boolean(routeView && (config || entry));

    setActiveNav(hub, config ? pathname : sourcePath || '/logs');
    if (hub.classList.contains('is-content-route') !== isContentRoute) {
      hub.classList.toggle('is-content-route', isContentRoute);
      hub.dispatchEvent(new Event('byteforge:routechange'));
    }
    document.title = isContentRoute ? `${(entry || config).title} - ByteForge` : HOME_TITLE;

    const theme = config?.theme || (entry?.collection === 'academic' ? 'ink' : '');
    if (theme) hub.dataset.routeTheme = theme;
    else delete hub.dataset.routeTheme;

    if (!routeView) return;
    routeView.hidden = !isContentRoute;
    if (!isContentRoute) {
      routeView.replaceChildren();
      return;
    }

    activeRoute = new AbortController();
    const { signal } = activeRoute;
    hub.classList.add('is-route-return');
    if (entry) {
      routeView.innerHTML = renderDocumentDetail(entry, sourcePath);
      routeView.addEventListener('click', (event) => {
        if (!event.target.closest('[data-back-button]')) return;

        if (history.state?.byteforgeNavigation) history.back();
        else navigateToRoute(new URL(sourcePath, location.origin));
      }, { signal });
      import('./feedback.js').then(({ initFeedbackForm, trackEvent }) => {
        if (signal.aborted) return;
        initFeedbackForm(routeView, entry);
        trackEvent(entry.path, 'view', entry.id);
      }).catch(() => {
        // A failed feedback download does not affect the document.
      });
    } else {
      routeView.innerHTML = renderCollectionRoute(config);
      if (config.search) initSearch(routeView, config, signal);
    }

    scrollToRouteHash(routeView, signal);
  };

  const scheduleRouteRender = ({ scrollToTop = false } = {}) => {
    activeRoute?.abort();
    cancelClose();
    resetScroll = scrollToTop;
    if (routeFrame) return;
    routeFrame = requestAnimationFrame(() => {
      routeFrame = 0;
      renderRoute();
      if (resetScroll && !location.hash) window.scrollTo(0, 0);
      if (resetScroll) {
        const heading = routeView.hidden ? hub.querySelector('.brand-block h1') : routeView.querySelector('h1');
        heading?.setAttribute('tabindex', '-1');
        heading?.focus({ preventScroll: true });
      }
    });
  };

  const navigateToRoute = (url) => {
    if (url.origin !== location.origin) return false;
    const path = getRoutePath(url);
    if (path !== '/' && !Object.hasOwn(routeData, path) && !Object.hasOwn(documentRoutes, path)) return false;
    if (path === getRoutePath(location) && url.search === location.search && url.hash === location.hash) return true;

    sessionStorage.setItem(skipKey, '1');
    hub.classList.add('is-route-return');
    history.pushState({ byteforgeNavigation: true }, '', url);
    scheduleRouteRender({ scrollToTop: true });
    return true;
  };

  const closeRoute = () => {
    if (closeTimer !== undefined) return;
    const goHome = () => navigateToRoute(new URL('/', location.origin));
    if (hub.classList.contains('is-motion-reduced') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      goHome();
      return;
    }

    routeView.classList.add('is-route-closing');
    closeTimer = setTimeout(goHome, 180);
  };

  hub.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const target = event.target.closest?.('a[href]');
    if (target) {
      if (target.hasAttribute('download') || (target.target && target.target !== '_self')) return;
      if (!target.closest('.cli-nav, .home-navigation') && !routeView?.contains(target)) return;
      if (navigateToRoute(new URL(target.href, location.origin))) {
        event.preventDefault();
        if (directory) directory.open = false;
      }
      return;
    }

    if (!routeView || routeView.hidden || routeView.contains(event.target)) return;
    if (event.target.closest?.('.cli-nav, .theme-toggle, .audio-toggle')) return;
    closeRoute();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && directory?.open) {
      directory.open = false;
      directory.querySelector('summary')?.focus();
      return;
    }
    if (event.key !== 'Escape' || event.defaultPrevented || !routeView || routeView.hidden) return;
    event.preventDefault();
    closeRoute();
  });

  window.addEventListener('popstate', () => {
    sessionStorage.setItem(skipKey, '1');
    scheduleRouteRender();
  });

  renderRoute();

  return { navigateToRoute };
};
