// The incoming trail and the impact use the same endpoint in scene pixels.
export const createImpactFlight = (width, endX, endY, random = Math.random) => {
  const x = width * (.18 + random() * .24);
  const y = -48;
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
