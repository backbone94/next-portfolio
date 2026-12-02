export type Position = { x: number; y: number };
export type TraceLocation = { row: number; column: number; traceIndex: number };
export type Ripple = Position & { startedAt: number };

type Spotlight = Position & { strength: number };
export type Wave = Position & { radius: number; strength: number };
type MatrixPoint = Position & { light: number };
type ProjectPoint = (x: number, y: number) => MatrixPoint;
type MatrixActivity = {
  changedBits: ReadonlyMap<string, number>;
  pulse: (TraceLocation & { progress: number }) | null;
  spotlight: Spotlight | null;
  waves: Wave[];
};

const tileWidth = 112;
const tileHeight = 80;
const tileRadius = Math.hypot(tileWidth / 2, tileHeight / 2) + 14;
const spotlightRadius = 144;
const waveFront = 50;
const waveTail = 115;
const rippleAmplitude = .1;
export const rippleDuration = 1200;

const traces = [
  [[10, 28], [30, 28], [30, 39], [49, 39]],
  [[101, 32], [85, 32], [85, 42], [66, 42]],
  [[10, 69], [37, 69], [37, 60], [47, 60]],
];
const tracePaths = traces.map(trace => {
  const path = [trace[0]];
  for (let index = 1; index < trace.length; index++) {
    const [x, y] = trace[index - 1];
    const [endX, endY] = trace[index];
    const length = Math.abs(endX - x) + Math.abs(endY - y);
    for (let step = 1; step <= length; step++) {
      path.push([x + Math.sign(endX - x) * step, y + Math.sign(endY - y) * step]);
    }
  }
  return path;
});
const traceVertices = tracePaths.map(path => path.filter(([x, y], index) => {
  if (index % 4 === 0 || index === path.length - 1) return true;
  const [prevX, prevY] = path[index - 1];
  const [nextX, nextY] = path[index + 1];
  return (x - prevX) * (nextY - y) !== (y - prevY) * (nextX - x);
}));

export function findTrace(point: Position): TraceLocation | null {
  const column = Math.floor(point.x / tileWidth);
  const row = Math.floor(point.y / tileHeight);
  const localX = point.x - column * tileWidth;
  const localY = point.y - row * tileHeight;
  let nearest = -1;
  let distanceSquared = 24 ** 2;

  tracePaths.forEach((path, traceIndex) => {
    for (const [x, y] of path) {
      const candidate = (localX - x) ** 2 + (localY - y) ** 2;
      if (candidate >= distanceSquared) continue;
      nearest = traceIndex;
      distanceSquared = candidate;
    }
  });

  return nearest < 0 ? null : { row, column, traceIndex: nearest };
}

export function rippleFrame(ripple: Ripple, time: number, reach: number): Wave {
  const progress = Math.min(1, Math.max(0, (time - ripple.startedAt) / rippleDuration));
  const spread = progress * progress * (3 - 2 * progress);
  const buildup = Math.min(1, progress / .085);
  const fadeIn = buildup * buildup * (3 - 2 * buildup);
  return {
    x: ripple.x,
    y: ripple.y,
    radius: 12 + reach * spread,
    strength: rippleAmplitude * fadeIn * (1 - progress) ** 1.05,
  };
}

function matrixPoint(x: number, y: number, spotlight: Spotlight | null, waves: Wave[]): MatrixPoint {
  let offsetX = 0;
  let offsetY = 0;
  let elevation = 0;
  let waveLight = 0;

  // 마루는 위로 들리고, 뒤따르는 골은 내려가면서 회로의 각 점을 서로 다르게 밀어낸다.
  for (const wave of waves) {
    const dx = x - wave.x;
    const dy = y - wave.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const phase = distance - wave.radius;
    const edge = phase / (phase < 0 ? waveTail : waveFront);
    if (Math.abs(edge) >= 1) continue;

    const envelope = (1 - edge * edge) ** 2 * wave.strength;
    const height = Math.cos(phase * .071) * envelope;
    const push = Math.sin(phase * .071) * envelope * 18 / Math.max(distance, 18);
    elevation += height;
    offsetX += dx * push;
    offsetY += dy * push;
    waveLight = Math.max(waveLight, envelope * .82);
  }

  let hoverLight = 0;
  if (spotlight) {
    const distance = Math.hypot(x - spotlight.x, y - spotlight.y);
    const fade = Math.max(0, 1 - Math.max(0, (distance - 39) / (spotlightRadius - 39)));
    hoverLight = spotlight.strength * .46 * fade;
  }

  const lift = Math.max(-1.3, Math.min(1.6, elevation));
  return {
    x: x + offsetX,
    y: y + offsetY - lift * 25,
    light: Math.min(1, Math.max(hoverLight, waveLight) * (1 + lift * .52)),
  };
}

function drawTrace(
  context: CanvasRenderingContext2D,
  points: number[][],
  project: ProjectPoint,
  opacity: number,
  start = 0,
  end = points.length - 1,
) {
  const [startX, startY] = points[start];
  let previous = project(startX, startY);
  for (let index = start + 1; index <= end; index++) {
    const [x, y] = points[index];
    const point = project(x, y);
    const light = (previous.light + point.light) / 2;
    if (light > .008) {
      context.globalAlpha = light * opacity;
      context.beginPath();
      context.moveTo(previous.x, previous.y);
      context.lineTo(point.x, point.y);
      context.stroke();
    }
    previous = point;
  }
}

function drawDot(context: CanvasRenderingContext2D, point: MatrixPoint, size: number, opacity: number) {
  if (point.light <= .008) return;
  context.globalAlpha = point.light * opacity;
  context.fillRect(point.x - size / 2, point.y - size / 2, size, size);
}

function drawBits(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  digitWidth: number,
  opacity: number,
  project: ProjectPoint,
) {
  for (let index = 0; index < text.length; index += 4) {
    const group = text.slice(index, index + 4);
    const left = x + index * digitWidth;
    const span = group.length * digitWidth;
    const start = project(left, y);
    const end = project(left + span, y);
    const light = (start.light + end.light) / 2;
    if (light <= .008) continue;

    context.save();
    context.translate(start.x, start.y);
    context.transform((end.x - start.x) / span, (end.y - start.y) / span, 0, 1, 0, 0);
    context.globalAlpha = light * opacity;
    context.fillText(group, 0, 0);
    context.restore();
  }
}

export function drawMatrix(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  pageLeft: number,
  pageTop: number,
  color: string,
  { changedBits, pulse, spotlight, waves }: MatrixActivity,
) {
  context.clearRect(0, 0, width, height);
  context.save();
  context.translate(-pageLeft, -pageTop);
  if (spotlight) {
    const { x, y, strength } = spotlight;
    const halo = context.createRadialGradient(x, y, 0, x, y, spotlightRadius);
    halo.addColorStop(0, color);
    halo.addColorStop(1, 'transparent');
    context.globalAlpha = strength * .042;
    context.fillStyle = halo;
    context.fillRect(x - spotlightRadius, y - spotlightRadius, spotlightRadius * 2, spotlightRadius * 2);
  }

  context.fillStyle = color;
  context.strokeStyle = color;
  context.font = '9px ui-monospace, monospace';
  context.textBaseline = 'top';
  context.lineWidth = 1;
  const digitWidth = context.measureText('0').width;
  const project: ProjectPoint = (x, y) => matrixPoint(x, y, spotlight, waves);

  const padding = 80;
  const firstColumn = Math.floor((pageLeft - padding) / tileWidth);
  const firstRow = Math.floor((pageTop - padding) / tileHeight);
  const endColumn = Math.ceil((pageLeft + width + padding) / tileWidth);
  const endRow = Math.ceil((pageTop + height + padding) / tileHeight);

  for (let row = firstRow; row < endRow; row++) {
    for (let column = firstColumn; column < endColumn; column++) {
      const left = column * tileWidth;
      const top = row * tileHeight;
      const x = left + tileWidth / 2;
      const y = top + tileHeight / 2;
      const nearSpotlight = spotlight && Math.hypot(x - spotlight.x, y - spotlight.y) < spotlightRadius + tileRadius;
      if (!nearSpotlight && !waves.some(wave => {
        const phase = Math.hypot(x - wave.x, y - wave.y) - wave.radius;
        return phase > -waveTail - tileRadius && phase < waveFront + tileRadius;
      })) continue;

      const bitMask = changedBits.get(`${row}:${column}`) ?? 0;
      const bits = ((column * 79 ^ row * 157 ^ 0x39af ^ bitMask) & 0xffff).toString(2).padStart(16, '0');
      drawBits(context, bits.slice(0, 8), left + 10, top + 9, digitWidth, .38, project);
      drawBits(context, bits.slice(8), left + 10 + 9 * digitWidth, top + 9, digitWidth, .38, project);
      drawBits(context, bits.slice(4, 12), left + 55, top + 54, digitWidth, .25, project);

      for (const trace of traceVertices) {
        const [[startX, startY]] = trace;
        const [endX, endY] = trace[trace.length - 1];
        const projectTrace: ProjectPoint = (x, y) => project(left + x + .5, top + y + .5);
        drawTrace(context, trace, projectTrace, .24);
        drawDot(context, projectTrace(startX, startY), 3, .34);
        drawDot(context, projectTrace(endX, endY), 3, .34);
      }

      for (let index = 0; index < 10; index++) {
        const point = project(left + 11.5 + index % 5 * 5, top + 48.5 + Math.floor(index / 5) * 5);
        drawDot(context, point, 3, bits[index + 4] === '1' ? .37 : .13);
      }

      if (pulse?.row === row && pulse.column === column) {
        const path = tracePaths[pulse.traceIndex];
        const head = Math.round(pulse.progress * (path.length - 1));
        const [x, y] = path[head];
        const projectPulse: ProjectPoint = (x, y) => project(left + x + .5, top + y + .5);
        drawTrace(context, path, projectPulse, .39, Math.max(0, head - 7), head);
        drawDot(context, projectPulse(x, y), 2, .68);
      }
    }
  }
  context.restore();
}
