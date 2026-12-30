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
const CROSSFADE = 1.35;

const drawPattern = (context, pattern, left, top, size, time, opacity, lightTheme) => {
  context.strokeStyle = lightTheme ? '#456d63' : '#97c7b4';
  context.lineWidth = .8;
  context.globalAlpha = opacity * (lightTheme ? .36 : .28);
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
    const shimmer = .78 + Math.sin(time * 1.9 + index * 2.4) * .22;
    const radius = index % 3 === 0 ? 1.8 : 1.2;
    context.fillStyle = lightTheme ? '#477268' : '#a9d4bf';
    context.globalAlpha = opacity * shimmer * (lightTheme ? .28 : .22);
    context.beginPath();
    context.arc(starX, starY, radius * 2.65, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = lightTheme ? '#395a50' : '#dae8ca';
    context.globalAlpha = opacity * shimmer * .9;
    context.beginPath();
    context.arc(starX, starY, radius, 0, Math.PI * 2);
    context.fill();
  }
};

export const drawConstellations = (context, width, height, compact, time, lightTheme) => {
  const index = Math.floor(time / CYCLE) % constellations.length;
  const blend = Math.min(1, Math.max(0, (time % CYCLE - CYCLE + CROSSFADE) / CROSSFADE));
  const opacity = blend * blend * (3 - 2 * blend);
  const size = compact ? Math.min(width * .32, 120) : Math.min(width * .16, height * .27, 215);
  const left = width * (compact ? .09 : .065);
  const top = height * (compact ? .59 : .66);

  drawPattern(context, constellations[index], left, top, size, time, 1 - opacity, lightTheme);
  if (opacity > 0) {
    const next = (index + 1) % constellations.length;
    drawPattern(context, constellations[next], left, top, size, time, opacity, lightTheme);
  }
  return index;
};
