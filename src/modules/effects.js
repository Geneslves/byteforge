import { initAmbientCanvas } from './ambient-canvas.js';

import { createImpactFlight } from './meteor-flight.js';

const initMeteorShower = (hub, motion) => {
  const compact = window.matchMedia('(max-width: 900px)');
  const container = document.createElement('div');
  container.className = 'meteor-container';
  container.setAttribute('aria-hidden', 'true');
  hub.appendChild(container);
  let timer;

  const canAnimate = () => !motion.matches && !document.hidden && !hub.classList.contains('is-content-route');

  const sync = () => {
    clearTimeout(timer);
    container.replaceChildren();
    if (canAnimate()) timer = setTimeout(spawn, 1600);
  };

  const spawn = () => {
    if (!canAnimate()) return;
    const flight = createImpactFlight(hub.clientWidth, hub.clientHeight, compact.matches);
    const meteor = document.createElement('div');
    meteor.className = 'meteor meteor-lite';
    meteor.style.left = `${flight.x - 2}px`;
    meteor.style.top = `${flight.y - 2}px`;
    meteor.style.setProperty('--meteor-travel-x', `${flight.endX - flight.x}px`);
    meteor.style.setProperty('--meteor-travel-y', `${flight.endY - flight.y}px`);
    meteor.style.setProperty('--meteor-angle', `${Math.atan2(flight.directionY, flight.directionX)}rad`);
    meteor.style.animationDuration = `${flight.duration}s`;
    container.appendChild(meteor);
    meteor.addEventListener('animationend', () => {
      meteor.remove();
      if (!canAnimate()) return;
      const impact = document.createElement('div');
      impact.className = 'meteor-impact';
      impact.style.left = `${flight.endX}px`;
      impact.style.top = `${flight.endY}px`;
      container.appendChild(impact);
      impact.addEventListener('animationend', () => impact.remove(), { once: true });
    }, { once: true });
    timer = setTimeout(spawn, compact.matches ? 5900 : 4900);
  };

  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  hub.addEventListener('byteforge:routechange', sync);
  window.addEventListener('resize', sync, { passive: true });
  sync();
};

const initHomeParallax = (hub, motion) => {
  const current = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const fallbackLayers = hub.classList.contains('is-ambient-canvas') ? [] : [
    ['back', '.datafield', -18, -12],
    ['star', '.starfield', 16, 11],
    ['stage', '.stage', 26, 18],
  ];
  const layers = [
    ...fallbackLayers,
    ['orbit', '.orbit-layer', 34, 24],
    ['light', '.lightfield', 12, 9],
    ['core', '.hotspot', 8, 6],
  ].map(([name, selector, x, y]) => ({ name, layer: hub.querySelector(selector), x, y }))
    .filter(({ layer }) => layer);
  let bounds = null;
  let rafId = 0;
  let lastFrame = 0;

  const clamp = (value) => Math.max(-1, Math.min(1, value));

  const updateParallax = (now) => {
    const seconds = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 1 / 60;
    const blend = 1 - Math.exp(-10 * seconds);
    const dx = target.x - current.x;
    const dy = target.y - current.y;
    current.x += dx * blend;
    current.y += dy * blend;
    lastFrame = now;

    for (const { name, layer, x, y } of layers) {
      const offsetX = (current.x * x).toFixed(2);
      const offsetY = (current.y * y).toFixed(2);
      layer.style.setProperty(
        `--parallax-${name}`,
        `translate3d(${offsetX}px, ${offsetY}px, 0)`,
      );
    }

    if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
      rafId = requestAnimationFrame(updateParallax);
    } else {
      rafId = 0;
      lastFrame = 0;
    }
  };

  const requestParallaxFrame = () => {
    if (!rafId) rafId = requestAnimationFrame(updateParallax);
  };

  hub.addEventListener('pointerenter', () => {
    bounds = hub.getBoundingClientRect();
  }, { passive: true });

  hub.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || motion.matches || hub.classList.contains('is-content-route')) return;
    bounds ??= hub.getBoundingClientRect();
    target.x = clamp(((event.clientX - bounds.left) / bounds.width - 0.5) * 2);
    target.y = clamp(((event.clientY - bounds.top) / bounds.height - 0.5) * 2);
    requestParallaxFrame();
  }, { passive: true });

  hub.addEventListener('pointerleave', () => {
    target.x = 0;
    target.y = 0;
    if (rafId || current.x || current.y) requestParallaxFrame();
  });

  const resetParallax = () => {
    cancelAnimationFrame(rafId);
    rafId = 0;
    lastFrame = 0;
    bounds = null;
    current.x = current.y = target.x = target.y = 0;
    for (const { name, layer } of layers) layer.style.removeProperty(`--parallax-${name}`);
  };
  hub.addEventListener('byteforge:routechange', resetParallax);
  motion.addEventListener('change', resetParallax);
  document.addEventListener('visibilitychange', resetParallax);

  window.addEventListener('resize', () => {
    bounds = null;
  }, { passive: true });
};

const scheduleIdle = (callback, { timeout = 1800 } = {}) => {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(callback, { timeout });
    return;
  }

  window.setTimeout(callback, timeout);
};

const initMotionBudget = (hub, motion) => {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const constrainedDevice =
    window.matchMedia('(update: slow)').matches ||
    connection?.saveData === true ||
    (Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4) ||
    (Number.isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency <= 4);

  const syncMotion = () => {
    hub.classList.toggle('is-motion-reduced', motion.matches);
    hub.classList.toggle('is-ambient-lite', constrainedDevice && !motion.matches);
  };
  motion.addEventListener('change', syncMotion);
  syncMotion();

  const syncVisibility = () => {
    hub.classList.toggle('is-page-hidden', document.hidden);
  };
  syncVisibility();
  document.addEventListener('visibilitychange', syncVisibility, { passive: true });

  return {
    constrainedDevice,
  };
};

const markBootComplete = (hub) => {
  const boot = hub.querySelector('.boot-sequence');
  if (!boot) return;

  const complete = () => {
    hub.classList.add('is-boot-complete');
    hub.classList.remove('is-performance-lite');
  };
  boot.addEventListener('animationend', (event) => {
    if (event.animationName === 'boot-away') complete();
  }, { once: true });
  window.setTimeout(complete, 1300);
};

export const initEffects = (hub) => {
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion = new EventTarget();
  Object.defineProperty(motion, 'matches', {
    get: () => systemMotion.matches || localStorage.getItem('byteforge:reduced-motion') === '1',
  });
  const syncMotion = () => motion.dispatchEvent(new Event('change'));
  const syncReading = () => hub.classList.toggle(
    'is-compact-reading', localStorage.getItem('byteforge:compact-mode') === '1',
  );
  systemMotion.addEventListener('change', syncMotion);
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === 'byteforge:reduced-motion') syncMotion();
    if (!event.key || event.key === 'byteforge:compact-mode') syncReading();
  });
  syncReading();
  hub.classList.add('is-performance-lite');
  const { constrainedDevice } = initMotionBudget(hub, motion);
  markBootComplete(hub);
  initAmbientCanvas(hub, { constrained: constrainedDevice, motion });
  initHomeParallax(hub, motion);

  if (!hub.classList.contains('is-ambient-canvas')) scheduleIdle(() => initMeteorShower(hub, motion));

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) hub.classList.add('is-route-return');
  });
};

export const initKeyboardNav = (hub) => {
  const planets = Array.from(hub.querySelectorAll('.planet:not([data-kind="future"])'));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && document.activeElement.classList.contains('planet')) {
      event.preventDefault();
      document.activeElement.click();
    }
  });

  planets.forEach((planet, index) => {
    planet.setAttribute('tabindex', '0');
    planet.setAttribute('role', 'button');
    if (!planet.hasAttribute('aria-label')) {
      planet.setAttribute('aria-label', planet.textContent.trim() || `Planet ${index + 1}`);
    }
  });
};
