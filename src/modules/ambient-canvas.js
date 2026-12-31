import { drawConstellations } from './constellations.js';
import { createImpactFlight, createPassFlight, createShowerFlights, meteorDelay, meteorTiming } from './meteor-flight.js';

const TAU = Math.PI * 2;

const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const modulo = (value, divisor) => ((value % divisor) + divisor) % divisor;
const customValue = (node, name) => node.style.getPropertyValue(name).trim();
const customNumber = (node, name, fallback = 0) => {
  const parsed = Number.parseFloat(customValue(node, name));
  return Number.isFinite(parsed) ? parsed : fallback;
};
const STREAM_FONT = '"Fira Code", "Cascadia Mono", Consolas, monospace';

const createScene = (hub) => ({
  stars: [...hub.querySelectorAll('.star-glint')].map((node, index) => ({
    x: customNumber(node, '--x') / 100,
    y: customNumber(node, '--y') / 100,
    size: customNumber(node, '--s', 1.5),
    ray: customNumber(node, '--ray-w', 18),
    color: customValue(node, '--c') || '#ebdbb2',
    opacity: customNumber(node, '--o', 0.6),
    rotation: customNumber(node, '--r') * Math.PI / 180,
    duration: customNumber(node, '--t', 5.5),
    delay: customNumber(node, '--d'),
    depth: 0.35 + (index % 7) * 0.08,
    driftRadiusX: 5 + (index % 6) * 1.7,
    driftRadiusY: 3 + (index % 5) * 1.35,
    driftDuration: 24 + (index % 9) * 2.9,
    driftPhase: modulo(index * 0.61803398875, 1) * TAU,
    shimmerPhase: modulo(index * 0.38196601125, 1),
    hasRays: index % 4 === 0,
  })),
  streams: [...hub.querySelectorAll('.stream-line')].map((node, index) => ({
    x: customNumber(node, '--x') / 100,
    y: customNumber(node, '--y') / 100,
    color: customValue(node, '--c') || '#8ec07c',
    opacity: customNumber(node, '--o', 0.5) * 0.46,
    fontSize: customNumber(node, '--fs', 12),
    rotation: customNumber(node, '--r') * Math.PI / 180,
    duration: customNumber(node, '--t', 12),
    delay: customNumber(node, '--d'),
    reverse: index % 2 === 1,
    text: node.querySelector('.stream-track span')?.textContent || '',
    tile: document.createElement('canvas'),
  })),
  particles: [...hub.querySelectorAll('.edge-particle')].map((node, index) => ({
    fromX: customNumber(node, '--from-x') / 100,
    fromY: customNumber(node, '--from-y') / 100,
    size: customNumber(node, '--s', 3),
    color: customValue(node, '--c') || '#fabd2f',
    travelX: customNumber(node, '--tx'),
    travelY: customNumber(node, '--ty'),
    trail: customNumber(node, '--trail', 110),
    phaseOffset: modulo(index * 0.61803398875, 1),
  })),
});

const STAR_BASE_PULSE = 0.22;
const TARGET_CANVAS_FPS = 75;
const MAX_SCENE_DELTA_SECONDS = 0.05;
const PARTICLE_CYCLE_DURATION = 8.6;
const PARTICLE_ACTIVE_WINDOW = 0.105;

const starPulse = (phase, shimmerPhase) => {
  const breathe = 0.5 - Math.cos(phase * TAU) * 0.5;
  const shimmer = Math.max(0, Math.sin((phase * 2 + shimmerPhase) * TAU)) ** 6;
  return clamp(STAR_BASE_PULSE + breathe * 0.5 + shimmer * 0.38, STAR_BASE_PULSE, 1);
};

const drawStar = (context, star, width, height, time, pointer, lightTheme) => {
  const twinkleDuration = star.duration * (lightTheme ? 1 : 0.72);
  const phase = modulo(time + star.delay, twinkleDuration) / twinkleDuration;
  const pulse = starPulse(phase, star.shimmerPhase);
  const alpha = star.opacity * pulse * (lightTheme ? 0.34 : 1);
  const twinkle = clamp((pulse - STAR_BASE_PULSE) / (1 - STAR_BASE_PULSE), 0, 1);

  const driftPhase = time / star.driftDuration * TAU + star.driftPhase;
  const x = star.x * width + Math.sin(driftPhase) * star.driftRadiusX + pointer.x * star.depth * 10;
  const y = star.y * height + Math.cos(driftPhase) * star.driftRadiusY + pointer.y * star.depth * 7;
  const rayStrength = clamp((twinkle - 0.42) / 0.58, 0, 1);
  const ray = Math.min(star.ray, 14) * (0.68 + rayStrength * 0.32);
  const cos = Math.cos(star.rotation);
  const sin = Math.sin(star.rotation);
  const halfRay = ray / 2;
  const crossRay = halfRay * 0.24;

  if (star.hasRays && twinkle >= 0.42) {
    context.strokeStyle = star.color;
    context.lineWidth = 0.7;
    context.globalAlpha = alpha * rayStrength * (lightTheme ? 0.12 : 0.3);
    context.beginPath();
    context.moveTo(x - cos * halfRay, y - sin * halfRay);
    context.lineTo(x + cos * halfRay, y + sin * halfRay);
    context.moveTo(x + sin * crossRay, y - cos * crossRay);
    context.lineTo(x - sin * crossRay, y + cos * crossRay);
    context.stroke();
  }

  context.fillStyle = star.color;
  context.globalAlpha = alpha * (lightTheme ? 0.08 : 0.3);
  context.beginPath();
  context.arc(x, y, Math.max(1.2, star.size * (1.35 + twinkle * 0.5)), 0, TAU);
  context.fill();

  context.fillStyle = star.color;
  context.globalAlpha = alpha;
  context.beginPath();
  context.arc(x, y, Math.max(0.7, star.size * (0.65 + pulse * 0.55)), 0, TAU);
  context.fill();
};

const prepareStreamTile = (stream, pixelRatio) => {
  const context = stream.tile.getContext('2d');
  const font = `${stream.fontSize}px ${STREAM_FONT}`;
  context.font = font;
  stream.patternWidth = Math.ceil(context.measureText(stream.text).width + 42);
  stream.patternHeight = stream.fontSize * 2;
  stream.tile.width = Math.ceil(stream.patternWidth * pixelRatio);
  stream.tile.height = Math.ceil(stream.patternHeight * pixelRatio);
  context.scale(pixelRatio, pixelRatio);
  context.font = font;
  context.fillStyle = stream.color;
  context.textBaseline = 'middle';
  context.fillText(stream.text, 0, stream.patternHeight / 2);
};

const drawStream = (context, stream, width, height, time, pointer, lightTheme) => {
  if (!stream.text || !stream.patternWidth) return;

  const phase = modulo(time + stream.delay, stream.duration) / stream.duration;
  const direction = stream.reverse ? 1 : -1;
  const offset = direction * phase * stream.patternWidth;
  const start = -stream.patternWidth * 2 + modulo(offset, stream.patternWidth);

  context.save();
  context.translate(
    stream.x * width - pointer.x * 7,
    stream.y * height - pointer.y * 5,
  );
  context.rotate(stream.rotation);
  context.globalAlpha = stream.opacity * (lightTheme ? 0.64 : 1);

  for (let x = start; x < width * 1.7; x += stream.patternWidth) {
    context.drawImage(stream.tile, x, -stream.patternHeight / 2, stream.patternWidth, stream.patternHeight);
  }
  context.restore();
};

const drawParticle = (context, particle, stage, time, pointer) => {
  const phase = modulo(time / PARTICLE_CYCLE_DURATION + particle.phaseOffset, 1);
  if (phase >= PARTICLE_ACTIVE_WINDOW) return;

  const progress = phase / PARTICLE_ACTIVE_WINDOW;
  const pulse = phase < 0.02
    ? phase / 0.02
    : phase > 0.085
      ? (PARTICLE_ACTIVE_WINDOW - phase) / 0.02
      : 0.96;
  const alpha = pulse * .58;
  const x = stage.x + stage.width * particle.fromX + particle.travelX * progress + pointer.x * 12;
  const y = stage.y + stage.height * particle.fromY + particle.travelY * progress + pointer.y * 9;
  const magnitude = Math.hypot(particle.travelX, particle.travelY) || 1;
  const trailLength = Math.min(particle.trail * .76, 108);
  const trailX = particle.travelX / magnitude * trailLength;
  const trailY = particle.travelY / magnitude * trailLength;
  const trailGradient = context.createLinearGradient(x - trailX, y - trailY, x, y);
  trailGradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
  trailGradient.addColorStop(0.42, particle.color);
  trailGradient.addColorStop(0.82, particle.color);
  trailGradient.addColorStop(1, '#fdf4cb');
  context.lineCap = 'round';

  context.strokeStyle = trailGradient;
  context.globalAlpha = alpha * 0.24;
  context.lineWidth = particle.size * 2;
  context.beginPath();
  context.moveTo(x - trailX, y - trailY);
  context.lineTo(x, y);
  context.stroke();

  context.globalAlpha = alpha * 0.9;
  context.lineWidth = 1.25;
  context.beginPath();
  context.moveTo(x - trailX, y - trailY);
  context.lineTo(x, y);
  context.stroke();

  context.fillStyle = particle.color;
  context.globalAlpha = alpha * 0.24;
  context.beginPath();
  context.arc(x, y, particle.size * 1.45, 0, TAU);
  context.fill();

  context.fillStyle = '#fdf4cb';
  context.globalAlpha = alpha;
  context.beginPath();
  context.arc(x, y, particle.size * 0.55, 0, TAU);
  context.fill();
};

const IMPACT_DURATION = .78;
const TRAIL_FADE_DURATION = .16;
const WAKE_DURATION = .98;

const drawImpact = (context, meteor, elapsed, radiusLimit, lightTheme) => {
  const progress = elapsed / IMPACT_DURATION;
  const remaining = 1 - progress;
  const radius = radiusLimit * (.22 + .78 * (1 - remaining ** 2.5));
  const { landedX: x, landedY: y, directionX, directionY } = meteor;
  const flash = context.createRadialGradient(x, y, 0, x, y, radius);
  flash.addColorStop(0, lightTheme ? '#bc5126' : '#fff4d7');
  flash.addColorStop(.24, '#ff9c56');
  flash.addColorStop(1, 'rgba(255, 132, 65, 0)');
  context.fillStyle = flash;
  context.globalAlpha = remaining ** 2 * (lightTheme ? .24 : .56);
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);

  context.strokeStyle = lightTheme ? '#9c4c30' : '#ffbd81';
  context.globalAlpha = Math.min(elapsed * 32, 1) * remaining ** 1.5 * .72;
  context.lineWidth = 1.35;
  context.beginPath();
  context.arc(x, y, radius * .83, 0, TAU);
  context.stroke();

  const incomingAngle = Math.atan2(directionY, directionX);
  context.fillStyle = lightTheme ? '#ab4e24' : '#ffd395';
  context.globalAlpha = remaining ** 2 * .86;
  for (let index = 0; index < 10; index += 1) {
    const angle = index * TAU / 10 + incomingAngle;
    const distance = radius * (.56 + (index % 4) * .18);
    const drift = progress * radiusLimit * .28;
    context.beginPath();
    context.arc(
      x + Math.cos(angle) * distance + directionX * drift,
      y + Math.sin(angle) * distance + directionY * drift,
      1 + (index % 3) * .42,
      0, TAU,
    );
    context.fill();
  }
};

const drawPassWake = (context, meteor, elapsed, lightTheme) => {
  const progress = elapsed / WAKE_DURATION;
  const remaining = 1 - progress;
  const { endX, endY, directionX, directionY } = meteor;
  const color = lightTheme ? meteor.lightColor : meteor.color;
  const forward = progress * 30;
  const tail = meteor.length * (.25 + .48 * remaining);
  const x = endX + directionX * forward;
  const y = endY + directionY * forward;
  const tailX = x - directionX * tail;
  const tailY = y - directionY * tail;
  const glow = context.createLinearGradient(tailX, tailY, x, y);
  glow.addColorStop(0, `${color}00`);
  glow.addColorStop(.69, color);
  glow.addColorStop(1, `${color}60`);
  context.strokeStyle = glow;
  context.lineWidth = meteor.thickness * (.65 + .75 * remaining);
  context.globalAlpha = remaining ** 1.6 * .67;
  context.beginPath();
  context.moveTo(tailX, tailY);
  context.lineTo(x, y);
  context.stroke();

  context.fillStyle = color;
  context.globalAlpha = remaining ** 1.35 * .86;
  context.beginPath();
  for (let index = 0; index < 5; index += 1) {
    const drift = progress * (14 + index * 4) - index * meteor.length * .09;
    const spread = (index - 2) * (1.2 + progress * 4);
    const sparkX = x + directionX * drift - directionY * spread;
    const sparkY = y + directionY * drift + directionX * spread;
    const radius = (1.45 - index * .16) * (.7 + remaining * .3);
    context.moveTo(sparkX + radius, sparkY);
    context.arc(sparkX, sparkY, radius, 0, TAU);
  }
  context.fill();
};

const drawMeteor = (context, meteor, progress, lightTheme, offsetX = 0, offsetY = 0, fade = 1) => {
  if (progress < 0) return;

  const travelProgress = meteor.impact ? progress * (.72 + .28 * progress) : progress;
  const x = offsetX + meteor.x + meteor.travel * travelProgress * meteor.directionX;
  const y = offsetY + meteor.y + meteor.travel * travelProgress * meteor.directionY;
  const strength = meteor.impact
    ? Math.min(progress * 5, 1) * (.52 + progress * .39)
    : Math.min(progress * 6, 1) * (.93 - progress * .24);
  const alpha = strength * fade;
  const color = lightTheme ? meteor.lightColor : meteor.color;
  const tipColor = meteor.impact ? '#fdf4cb' : color;
  const fullTrail = meteor.length * (0.55 + strength * 0.45);
  const trail = meteor.kind === 'shower' ? Math.min(fullTrail, meteor.travel * progress) : fullTrail;
  const trailX = trail * meteor.directionX;
  const trailY = trail * meteor.directionY;
  const outerTrail = context.createLinearGradient(x - trailX, y - trailY, x, y);
  outerTrail.addColorStop(0, `${color}00`);
  outerTrail.addColorStop(.52, `${color}48`);
  outerTrail.addColorStop(1, tipColor);
  const coreTrail = context.createLinearGradient(x - trailX, y - trailY, x, y);
  coreTrail.addColorStop(0, `${color}00`);
  coreTrail.addColorStop(.68, color);
  coreTrail.addColorStop(1, tipColor);
  context.lineCap = 'round';

  context.strokeStyle = outerTrail;
  context.globalAlpha = alpha * 0.84;
  context.lineWidth = meteor.thickness * 4.2;
  context.beginPath();
  context.moveTo(x - trailX, y - trailY);
  context.lineTo(x, y);
  context.stroke();

  context.strokeStyle = coreTrail;
  context.globalAlpha = alpha * 0.9;
  context.lineWidth = meteor.thickness * 1.2;
  context.beginPath();
  context.moveTo(x - trailX, y - trailY);
  context.lineTo(x, y);
  context.stroke();

  context.strokeStyle = tipColor;
  context.globalAlpha = alpha * 0.82;
  context.lineWidth = 0.7;
  context.beginPath();
  context.moveTo(x - trailX * 0.34, y - trailY * 0.34);
  context.lineTo(x, y);
  context.stroke();

  context.fillStyle = color;
  context.globalAlpha = alpha * 0.38;
  context.beginPath();
  context.arc(x, y, meteor.thickness * 4.4, 0, TAU);
  context.fill();

  context.fillStyle = tipColor;
  context.globalAlpha = alpha;
  context.beginPath();
  context.arc(x, y, meteor.thickness * 1.45, 0, TAU);
  context.fill();
};

export const initAmbientCanvas = (hub, { constrained, motion, core, coreOffset, onImpact }) => {
  const contextOptions = { alpha: true, desynchronized: true };
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', contextOptions);
  if (!context) return null;

  const scene = createScene(hub);
  const compact = window.matchMedia('(max-width: 900px)');
  const targetCanvasFps = constrained ? 60 : TARGET_CANVAS_FPS;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const layout = { left: 0, top: 0, width: 1, height: 1, coreX: 0, coreY: 0, pixelRatio: 1, stage: { x: 0, y: 0, width: 1, height: 1 } };
  const stats = { frames: 0, drawTime: 0, maxDrawTime: 0, measuredAt: performance.now(), measuredFrames: 0, fps: 0 };
  const meteors = [];
  const schedule = Object.entries(meteorTiming).map(([kind, timing]) => ({ kind, timing, next: meteorDelay(timing, true, compact.matches) }));
  const lastPasses = { flyby: null, low: null, shower: null };
  const cadence = { lastRafAt: 0, rafIntervals: [], rafFrames: 0, refreshFps: 60, renderStride: 1, lastDrawAt: 0, intervalTotal: 0, intervalSquared: 0, intervalSamples: 0, maxInterval: 0 };
  let meteorEvents = 0;
  let impactEvents = 0;
  let lastImpact = null;
  let lastShower = null;
  let constellationIndex = 0;
  let lastSceneFrameAt = 0;
  let lastDrawSceneTime = 0;
  let sceneTime = 0;
  let animationFrame = 0;
  let running = false;
  let resizeFrame = 0;

  canvas.className = 'ambient-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hub.prepend(canvas);
  hub.classList.add('is-ambient-canvas');

  const resetFlights = () => {
    meteors.length = 0;
    for (const entry of schedule) entry.next = sceneTime + meteorDelay(entry.timing, true, compact.matches);
  };

  const resize = () => {
    if (hub.classList.contains('is-content-route')) return;

    const hubRect = hub.getBoundingClientRect();
    if (Math.abs(hubRect.width - layout.width) > 1 || Math.abs(hubRect.height - layout.height) > 1) {
      resetFlights();
    }
    const mobile = compact.matches;
    const pixelRatioCap = constrained ? 1.15 : mobile ? 1.25 : 1.5;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, pixelRatioCap);

    layout.left = hubRect.left;
    layout.top = hubRect.top;
    layout.width = Math.max(1, hubRect.width);
    layout.height = Math.max(1, hubRect.height);
    layout.coreX = core.offsetLeft;
    layout.coreY = core.offsetTop;
    layout.pixelRatio = pixelRatio;
    const stageWidth = mobile ? layout.width : Math.min(layout.width * 0.94, 920);
    const stageHeight = mobile ? 560 : Math.min(layout.width * 0.94, 680);
    const styles = getComputedStyle(hub);
    const stageCenterX = layout.width * (Number.parseFloat(styles.getPropertyValue('--forge-x')) || 50) / 100;
    const stageCenterY = layout.height * (Number.parseFloat(styles.getPropertyValue('--forge-y')) || 50) / 100;
    layout.stage = {
      x: stageCenterX - stageWidth / 2,
      y: stageCenterY - stageHeight / 2,
      width: stageWidth,
      height: stageHeight,
    };

    canvas.width = Math.round(layout.width * pixelRatio);
    canvas.height = Math.round(layout.height * pixelRatio);
    canvas.style.width = `${layout.width}px`;
    canvas.style.height = `${layout.height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    for (const stream of scene.streams) prepareStreamTile(stream, pixelRatio);
    if (motion.matches) draw(performance.now());
  };

  const requestResize = () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      resize();
    });
  };

  const publishStats = (lastDrawTime) => {
    const now = performance.now();
    const interval = now - stats.measuredAt;
    if (interval >= 1000) {
      stats.fps = Math.round((stats.frames - stats.measuredFrames) * 1000 / interval);
      stats.measuredAt = now;
      stats.measuredFrames = stats.frames;
    }

    window.__byteforgeAmbientStats = {
      mode: 'canvas',
      targetFps: running ? Math.round(cadence.refreshFps / cadence.renderStride) : 0,
      fps: stats.fps,
      frames: stats.frames,
      averageDrawMs: Number((stats.drawTime / Math.max(1, stats.frames)).toFixed(3)),
      lastDrawMs: Number(lastDrawTime.toFixed(3)),
      maxDrawMs: Number(stats.maxDrawTime.toFixed(3)),
      averageFrameMs: Number((cadence.intervalTotal / Math.max(1, cadence.intervalSamples)).toFixed(3)),
      frameJitterMs: Number(Math.sqrt(Math.max(0, cadence.intervalSquared / Math.max(1, cadence.intervalSamples) - (cadence.intervalTotal / Math.max(1, cadence.intervalSamples)) ** 2)).toFixed(3)),
      maxFrameMs: Number(cadence.maxInterval.toFixed(3)),
      refreshFps: Math.round(cadence.refreshFps),
      renderStride: cadence.renderStride,
      pixelRatio: layout.pixelRatio,
      stars: scene.stars.length,
      streams: scene.streams.length,
      particles: scene.particles.length,
      meteors: meteors.length,
      meteorEvents,
      impactEvents,
      lastImpact,
      lastShower,
      lastPasses: { ...lastPasses },
      constellationIndex,
    };
  };

  const draw = (timeMs, time = sceneTime) => {
    const drawStartedAt = performance.now();
    const lightTheme = hub.dataset.theme === 'light';
    if (cadence.lastDrawAt) {
      const interval = timeMs - cadence.lastDrawAt;
      if (interval > 0 && interval < 250) {
        cadence.intervalTotal += interval;
        cadence.intervalSquared += interval * interval;
        cadence.intervalSamples += 1;
        cadence.maxInterval = Math.max(cadence.maxInterval, interval);
      }
    }
    cadence.lastDrawAt = timeMs;
    const drawDelta = clamp(time - lastDrawSceneTime, 0, MAX_SCENE_DELTA_SECONDS * 3);
    const pointerBlend = 1 - Math.exp(-8 * drawDelta);
    lastDrawSceneTime = time;
    pointer.x += (pointer.targetX - pointer.x) * pointerBlend;
    pointer.y += (pointer.targetY - pointer.y) * pointerBlend;

    context.clearRect(0, 0, layout.width, layout.height);
    for (const stream of scene.streams) drawStream(context, stream, layout.width, layout.height, time, pointer, lightTheme);
    for (const star of scene.stars) drawStar(context, star, layout.width, layout.height, time, pointer, lightTheme);
    const mobile = compact.matches;
    const still = motion.matches;
    constellationIndex = drawConstellations(context, layout.width, layout.height, mobile, time, lightTheme, still);
    for (const particle of scene.particles) drawParticle(context, particle, layout.stage, time, pointer);
    if (!still) {
      for (const entry of schedule) {
        if (time < entry.next) continue;
        entry.next = time + meteorDelay(entry.timing, false, mobile);
        if (entry.kind === 'shower') {
          const flights = createShowerFlights({ ...layout, compact: mobile, constrained });
          for (const { delay, ...flight } of flights) meteors.push({ ...flight, bornAt: time + delay });
          lastShower = { count: flights.length, sceneTime: time };
          meteorEvents += flights.length;
          publishStats(0);
          continue;
        }
        const flight = entry.kind === 'core'
          ? {
            ...createImpactFlight(layout.width, layout.coreX, layout.coreY),
            impact: true,
            length: mobile ? 123 : 210,
            thickness: mobile ? 1.45 : 1.9,
            color: '#fabd2f',
            lightColor: '#c37326',
          }
          : createPassFlight(entry.kind, layout.width, layout.height, mobile);
        meteors.push({ ...flight, bornAt: time });
        meteorEvents += 1;
      }
      for (let index = meteors.length - 1; index >= 0; index -= 1) {
        const meteor = meteors[index];
        const elapsed = time - meteor.bornAt - meteor.duration;
        if (elapsed < 0) {
          const progress = 1 + elapsed / meteor.duration;
          if (meteor.impact) drawMeteor(context, meteor, progress, lightTheme, coreOffset.x, coreOffset.y);
          else drawMeteor(context, meteor, progress, lightTheme);
        } else if (meteor.impact && elapsed < IMPACT_DURATION) {
          if (!meteor.landed) {
            meteor.landed = true;
            meteor.landedX = meteor.endX + coreOffset.x;
            meteor.landedY = meteor.endY + coreOffset.y;
            impactEvents += 1;
            lastImpact = { x: meteor.landedX, y: meteor.landedY, sceneTime: time };
            onImpact();
            publishStats(0);
          }
          if (elapsed < TRAIL_FADE_DURATION) {
            const fade = (1 - elapsed / TRAIL_FADE_DURATION) ** 2;
            drawMeteor(context, meteor, 1, lightTheme, meteor.landedX - meteor.endX, meteor.landedY - meteor.endY, fade);
          }
          drawImpact(context, meteor, elapsed, clamp(layout.width * .104, 45, 112), lightTheme);
        } else if (!meteor.impact && elapsed < WAKE_DURATION) {
          if (!meteor.landed) {
            meteor.landed = true;
            lastPasses[meteor.kind] = { x: meteor.endX, y: meteor.endY, sceneTime: time };
            publishStats(0);
          }
          drawPassWake(context, meteor, elapsed, lightTheme);
        } else {
          meteors.splice(index, 1);
        }
      }
    }

    context.globalAlpha = 1;
    const drawTime = performance.now() - drawStartedAt;
    stats.frames += 1;
    stats.drawTime += drawTime;
    stats.maxDrawTime = Math.max(stats.maxDrawTime, drawTime);

    if (stats.frames % 120 === 0) {
      publishStats(drawTime);
    }
    if (!constrained && stats.frames === 180 && stats.drawTime / stats.frames > 6) {
      cadence.renderStride *= 2;
    }
    if (!constrained && stats.frames === 360 && stats.drawTime / stats.frames > 4) {
      cadence.renderStride = Math.min(cadence.renderStride * 2, 4);
    }
  };

  const tick = (now) => {
    if (!running) return;
    animationFrame = requestAnimationFrame(tick);
    if (lastSceneFrameAt) {
      const frameDelta = clamp(
        (now - lastSceneFrameAt) / 1000,
        0,
        MAX_SCENE_DELTA_SECONDS,
      );
      sceneTime += frameDelta;
    }
    lastSceneFrameAt = now;
    if (cadence.lastRafAt) {
      const interval = now - cadence.lastRafAt;
      if (interval > 2 && interval < 40 && cadence.rafIntervals.length < 24) {
        cadence.rafIntervals.push(interval);
        if (cadence.rafIntervals.length === 24) {
          const ordered = [...cadence.rafIntervals].sort((a, b) => a - b);
          const median = ordered[Math.floor(ordered.length / 2)];
          cadence.refreshFps = clamp(1000 / median, 30, 360);
          cadence.renderStride = Math.max(1, Math.round(cadence.refreshFps / targetCanvasFps));
        }
      }
    }
    cadence.lastRafAt = now;
    cadence.rafFrames += 1;
    if (cadence.rafFrames % cadence.renderStride !== 0) return;
    draw(now, sceneTime);
  };

  const start = () => {
    if (running) return;
    running = true;
    lastSceneFrameAt = 0;
    lastDrawSceneTime = sceneTime;
    cadence.lastRafAt = 0;
    cadence.rafFrames = 0;
    cadence.rafIntervals = [];
    cadence.lastDrawAt = 0;
    animationFrame = requestAnimationFrame(tick);
  };

  const stop = () => {
    running = false;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  };

  const syncScene = () => {
    if (document.hidden || motion.matches || hub.classList.contains('is-content-route')) {
      stop();
      resetFlights();
      publishStats(0);
      if (motion.matches && !document.hidden) requestResize();
    } else {
      requestResize();
      start();
    }
  };

  hub.addEventListener('pointermove', (event) => {
    if (!running || event.pointerType === 'touch') return;
    pointer.targetX = clamp(((event.clientX - layout.left) / layout.width - 0.5) * 2, -1, 1);
    pointer.targetY = clamp(((event.clientY - layout.top) / layout.height - 0.5) * 2, -1, 1);
  }, { passive: true });
  hub.addEventListener('pointerleave', () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  }, { passive: true });
  document.addEventListener('visibilitychange', syncScene, { passive: true });
  hub.addEventListener('byteforge:routechange', syncScene);
  motion.addEventListener('change', syncScene);
  window.addEventListener('resize', requestResize, { passive: true });

  const observer = 'ResizeObserver' in window ? new ResizeObserver(requestResize) : null;
  observer?.observe(hub);

  syncScene();
  publishStats(0);
  document.fonts?.ready.then(requestResize);

  return {
    canvas,
    stop,
    resize: requestResize,
  };
};
