export const meteorTiming = {
  core: { first: 1.4, interval: 6.4, mobileDelay: .8, jitter: 1.6 },
  flyby: { first: 3.4, interval: 8.5, mobileDelay: 1.3, jitter: 2 },
  low: { first: 5.35, interval: 10.8, mobileDelay: 1.4, jitter: 2.5 },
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
      duration: compact ? 1.04 : 1.18,
      length: compact ? 65 : 105,
      thickness: 1.15,
      color: '#9bbdb1',
      lightColor: '#487463',
    };
  }

  return {
    ...createFlight(width * (.69 + random() * .04), -30, width * .94, height * (.33 + random() * .04)),
    kind,
    duration: compact ? 1.24 : 1.34,
    length: compact ? 92 : 148,
    thickness: 1.35,
    color: '#88c0dc',
    lightColor: '#396e89',
  };
};
