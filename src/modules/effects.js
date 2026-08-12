import { initAmbientCanvas } from './ambient-canvas.js';

const createMeteor = (lite = false) => {
  const meteor = document.createElement('div');
  meteor.className = lite ? 'meteor meteor-lite' : 'meteor';

  const width = window.innerWidth || document.documentElement.clientWidth || 1200;
  const height = window.innerHeight || document.documentElement.clientHeight || 800;
  const tailPadding = 220;
  const edge = Math.random();
  let startX;
  let startY;

  if (edge < 0.72) {
    startX = Math.random() * (width * 0.88) - tailPadding * 0.35;
    startY = -tailPadding;
  } else {
    startX = -tailPadding;
    startY = Math.random() * (height * 0.46) - tailPadding * 0.25;
  }

  const travel = Math.max(width - startX, height - startY) + tailPadding;
  const duration = Math.max(1.15, Math.min(2.35, travel / 760 + Math.random() * 0.35));
  const scale = Math.random() * 0.5 + 0.7;

  meteor.style.left = `${startX}px`;
  meteor.style.top = `${startY}px`;
  meteor.style.setProperty('--meteor-travel-x', `${travel}px`);
  meteor.style.setProperty('--meteor-travel-y', `${travel}px`);
  meteor.style.setProperty('--meteor-scale', scale.toFixed(2));
  meteor.style.animationDuration = `${duration}s`;
  meteor.dataset.duration = String(duration);

  return meteor;
};

const initMeteorShower = (hub) => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  // DOM 流星已被 Canvas 流星取代，这里保留轻量级版本作为补充
  const hasCanvas = hub.classList.contains('is-ambient-canvas');
  if (hasCanvas) return; // Canvas 已经处理流星，跳过 DOM 版本

  let container = document.querySelector('.meteor-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'meteor-container';
    hub.appendChild(container);
  }

  const isMobile = window.matchMedia('(max-width: 760px)').matches;
  const constrainedDevice =
    window.matchMedia('(update: slow)').matches ||
    (Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4);
  const lite = constrainedDevice || isMobile;

  const spawnMeteor = () => {
    const meteor = createMeteor(lite);
    container.appendChild(meteor);
    const duration = Number(meteor.dataset.duration) || 1.6;
    setTimeout(() => meteor.remove(), (duration + 0.3) * 1000);
  };

  const meteorBurst = () => {
    const burstCount = isMobile ? 1 : Math.floor(Math.random() * 2) + 1;
    for (let i = 0; i < burstCount; i += 1) {
      setTimeout(spawnMeteor, Math.random() * 1200);
    }
  };

  const continuousMeteors = () => {
    spawnMeteor();
    const delay = isMobile
      ? Math.random() * 10000 + 15000
      : Math.random() * 8000 + 12000;
    setTimeout(continuousMeteors, delay);
  };

  const scheduleBurst = () => {
    const delay = isMobile
      ? Math.random() * 22000 + 35000
      : Math.random() * 20000 + 28000;
    setTimeout(() => {
      meteorBurst();
      scheduleBurst();
    }, delay);
  };

  setTimeout(continuousMeteors, 8000);
  scheduleBurst();
};

const initParallax = (hub) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const current = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const layers = {
    back: hub.querySelector('.datafield'),
    star: hub.querySelector('.starfield'),
    stage: hub.querySelector('.stage'),
    orbit: hub.querySelector('.orbit-layer'),
    light: hub.querySelector('.lightfield'),
    core: hub.querySelector('.hotspot'),
  };
  let bounds = null;
  let rafId = 0;

  // 根据设备性能调整缓动速度
  const constrainedDevice =
    window.matchMedia('(update: slow)').matches ||
    (Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4);
  const lerpFactor = constrainedDevice ? 0.12 : 0.11;

  const clamp = (value) => Math.max(-1, Math.min(1, value));

  const updateParallax = () => {
    const dx = target.x - current.x;
    const dy = target.y - current.y;
    current.x += dx * lerpFactor;
    current.y += dy * lerpFactor;

    // 批量更新 transform，减少回流
    const backX = current.x * -18;
    const backY = current.y * -12;
    const starX = current.x * 16;
    const starY = current.y * 11;
    const stageX = current.x * 26;
    const stageY = current.y * 18;
    const orbitX = current.x * 34;
    const orbitY = current.y * 24;
    const lightX = current.x * 12;
    const lightY = current.y * 9;
    const coreX = current.x * 8;
    const coreY = current.y * 6;

    if (layers.back) layers.back.style.transform = `translate3d(${backX.toFixed(2)}px, ${backY.toFixed(2)}px, 0)`;
    if (layers.star) layers.star.style.transform = `translate3d(${starX.toFixed(2)}px, ${starY.toFixed(2)}px, 0)`;
    if (layers.stage) layers.stage.style.transform = `translate3d(${stageX.toFixed(2)}px, ${stageY.toFixed(2)}px, 0)`;
    if (layers.orbit) layers.orbit.style.transform = `translate3d(${orbitX.toFixed(2)}px, ${orbitY.toFixed(2)}px, 0)`;
    if (layers.light) layers.light.style.transform = `translate3d(${lightX.toFixed(2)}px, ${lightY.toFixed(2)}px, 0)`;
    if (layers.core) layers.core.style.transform = `translate3d(${coreX.toFixed(2)}px, ${coreY.toFixed(2)}px, 0)`;

    if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
      rafId = requestAnimationFrame(updateParallax);
    } else {
      rafId = 0;
    }
  };

  const requestParallaxFrame = () => {
    if (!rafId) rafId = requestAnimationFrame(updateParallax);
  };

  hub.addEventListener('pointerenter', () => {
    bounds = hub.getBoundingClientRect();
  }, { passive: true });

  hub.addEventListener('pointermove', (event) => {
    const rect = bounds || hub.getBoundingClientRect();
    target.x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2);
    target.y = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2);
    requestParallaxFrame();
  }, { passive: true });

  hub.addEventListener('pointerleave', () => {
    target.x = 0;
    target.y = 0;
    requestParallaxFrame();
  });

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

const initMotionBudget = (hub) => {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const constrainedDevice =
    window.matchMedia('(update: slow)').matches ||
    connection?.saveData === true ||
    (Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4) ||
    (Number.isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency <= 4);

  hub.classList.toggle('is-motion-reduced', prefersReducedMotion);
  hub.classList.toggle('is-ambient-lite', constrainedDevice && !prefersReducedMotion);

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
  hub.classList.add('is-performance-lite');
  const { constrainedDevice } = initMotionBudget(hub);
  markBootComplete(hub);
  initAmbientCanvas(hub, { constrained: constrainedDevice });
  initParallax(hub);

  // 初始化 DOM 流星（仅在 Canvas 不可用时）
  const hasCanvas = hub.classList.contains('is-ambient-canvas');
  if (!hasCanvas) {
    initMeteorShower(hub);
  }

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) hub.classList.add('is-route-return');
  });
};

export const initKeyboardNav = (hub) => {
  const planets = Array.from(hub.querySelectorAll('.planet:not([data-kind="future"])'));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && hub.classList.contains('is-content-route')) {
      event.preventDefault();
      hub.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }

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
