const constellations = [
  { // Cassiopeia
    stars: [[.06, .3], [.28, .51], [.45, .16], [.65, .45], [.89, .26]],
    paths: [[0, 1, 2, 3, 4]],
  },
  { // Cygnus
    stars: [[.14, .67], [.46, .43], [.8, .14], [.26, .19], [.62, .64], [.82, .73]],
    paths: [[0, 1, 2], [3, 1, 4, 5]],
  },
  { // Orion
    stars: [[.19, .17], [.65, .05], [.34, .4], [.44, .34], [.55, .28], [.59, .62], [.87, .49]],
    paths: [[0, 2, 3, 4, 1, 0], [2, 5, 6, 4]],
  },
];

const CYCLE = 7;
const FADE_IN = .82;
const FADE_OUT = .72;
const ease = (value) => value * value * (3 - 2 * value);

const drawPattern = (context, pattern, left, top, size, time, opacity, lightTheme, still) => {
  context.strokeStyle = lightTheme ? '#456d63' : '#97c7b4';
  context.lineWidth = .55;
  context.globalAlpha = opacity * (lightTheme ? .18 : .13);
  context.beginPath();
  for (const path of pattern.paths) {
    for (const [step, index] of path.entries()) {
      const [x, y] = pattern.stars[index];
      if (step === 0) context.moveTo(left + x * size, top + y * size * .64);
      else context.lineTo(left + x * size, top + y * size * .64);
    }
  }
  context.stroke();

  for (const [index, [x, y]] of pattern.stars.entries()) {
    const starX = left + x * size;
    const starY = top + y * size * .64;
    const phase = time * (1.8 + index % 3 * .65) + index * 2.4;
    const shimmer = still ? .45 : (.5 + Math.sin(phase) * .5) ** 2;
    const mainStar = index % 3 === 0;
    const radius = (mainStar ? 1.3 : 1.02) * (.83 + shimmer * .26);
    context.fillStyle = lightTheme ? '#477268' : '#a9d4bf';
    context.globalAlpha = opacity * shimmer * (lightTheme ? .11 : .13);
    context.beginPath();
    context.arc(starX, starY, radius * (1.6 + shimmer * .6), 0, Math.PI * 2);
    context.fill();
    context.fillStyle = lightTheme ? '#395a50' : '#dae8ca';
    context.globalAlpha = opacity * (.23 + shimmer * (mainStar ? .43 : .35));
    context.beginPath();
    context.arc(starX, starY, radius, 0, Math.PI * 2);
    context.fill();
  }
};

export const drawConstellations = (context, width, height, compact, time, lightTheme, still) => {
  const index = still ? 0 : Math.floor((time + FADE_IN) / CYCLE) % constellations.length;
  const phase = (time + FADE_IN) % CYCLE;
  const opacity = still ? 1 : ease(Math.min(1, phase / FADE_IN, (CYCLE - phase) / FADE_OUT));
  const size = compact ? Math.min(width * .32, 120) : Math.min(width * .16, height * .27, 215);
  const left = width * (compact ? .09 : .065);
  const top = height * (compact ? .59 : .66);

  if (opacity > 0) drawPattern(context, constellations[index], left, top, size, time, opacity, lightTheme, still);
  return index;
};
