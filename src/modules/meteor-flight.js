export const meteorTiming = {
  core: { first: 1.4, interval: 6.4, mobileDelay: .8, jitter: 1.6 },
  flyby: { first: 3.4, interval: 8.5, mobileDelay: 1.3, jitter: 2 },
  low: { first: 5.35, interval: 10.8, mobileDelay: 1.4, jitter: 2.5 },
  shower: { first: 5.5, firstJitter: 3.5, interval: 9, mobileDelay: 1.5, jitter: 11 },
};

export const meteorDelay = (timing, first, compact, random = Math.random) => {
  if (first) return timing.first + (timing.firstJitter ? timing.firstJitter * random() : 0);
  return timing.interval + (compact ? timing.mobileDelay : 0) + random() * timing.jitter;
};

const passTints = {
  flyby: { color: '#88c0dc', lightColor: '#396e89' },
  low: { color: '#9bbdb1', lightColor: '#487463' },
  shower: { color: '#a6c4db', lightColor: '#526e94' },
};

const createFlight = (x, y, endX, endY) => {
  const travel = Math.hypot(endX - x, endY - y);
  return {
    x,
    y,
    endX,
    endY,
    travel,
    directionX: (endX - x) / travel,
    directionY: (endY - y) / travel,
    duration: Math.max(.92, Math.min(1.65, travel / 620)),
  };
};

// The incoming trail and the impact use the same endpoint in scene pixels.
export const createImpactFlight = (width, endX, endY, random = Math.random) => (
  createFlight(width * (.18 + random() * .24), -48, endX, endY)
);

export const createPassFlight = (kind, width, height, compact, random = Math.random) => {
  if (kind === 'low') {
    const y = height * (compact ? .69 : .91);
    return {
      ...createFlight(-24, y, width * (.23 + random() * .06), y - Math.min(100, height * .12)),
      kind,
      duration: compact ? 1.22 : 1.42,
      length: compact ? 74 : 122,
      thickness: 1.32,
      ...passTints[kind],
    };
  }

  return {
    ...createFlight(width * (.69 + random() * .04), -30, width * .94, height * (.33 + random() * .04)),
    kind,
    duration: compact ? 1.36 : 1.47,
    length: compact ? 92 : 156,
    thickness: 1.48,
    ...passTints[kind],
  };
};

export const createShowerFlights = ({ width, height, coreX, coreY, compact, constrained }, random = Math.random) => {
  const gap = Math.min(width * .18, 150);
  const above = coreY - height * .16;
  const below = coreY + height * .16;
  const leftEnd = Math.min(coreX - gap - 30, width * .48);
  const rightStart = Math.max(coreX + gap, width * .68);
  const lanes = [
    [0, height * .12, leftEnd, height * .39],
    [-26, height * .39, leftEnd, height * .77],
    [width * .27, -28, width * .73, above],
    [rightStart, height * .1, width * .94, height * .67],
    [width * .28, below, width * .79, height * .92],
  ];
  const count = 1 + Math.floor(random() * (compact || constrained ? 2 : lanes.length));
  const startLane = Math.floor(random() * lanes.length);
  let delay = 0;

  return Array.from({ length: count }, (_, index) => {
    const [x, y, endX, endY] = lanes[(startLane + index * 2) % lanes.length];
    const shiftY = (.5 - random()) * height * .1;
    const spreadX = random() * width * .048;
    const flight = createFlight(x + spreadX, y + shiftY, endX - spreadX * .5, endY + shiftY);
    const size = random();
    if (index > 0) delay += .11 + random() * .18;
    return {
      ...flight,
      kind: 'shower',
      delay,
      duration: flight.duration * (.96 + size * .18),
      length: (compact ? 62 : 89) + size * (compact ? 28 : 65),
      thickness: .92 + size * .52,
      ...passTints.shower,
    };
  });
};
