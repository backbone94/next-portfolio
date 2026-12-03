import { circuitTracks, tileHeight, tileWidth, tracePaths, trackSteps } from './circuitTracks';
import type { MovingSignal } from './circuitSignals';

export type Position = { x: number; y: number };
export type TraceLocation = { row: number; column: number; traceIndex: number };

type Spotlight = Position & { strength: number };
type MatrixLight = Spotlight & { radius: number };
type LightAt = (x: number, y: number) => number;
type MatrixActivity = {
  changedBits: ReadonlyMap<string, number>;
  pulse: (TraceLocation & { progress: number }) | null;
  spotlight: Spotlight | null;
  movingSignals: MovingSignal[];
};

const tileRadius = Math.hypot(tileWidth / 2, tileHeight / 2) + 14;
const spotlightRadius = 144;

function centerPixels(path: number[][]): Position[] {
  return path.map(([x, y]) => ({ x: x + .5, y: y + .5 }));
}

const pulsePaths = tracePaths.map(centerPixels);
const trackVertices = circuitTracks.map(path => centerPixels(path.filter(([x, y], index) => {
  if (index % 6 === 0 || index === path.length - 1) return true;
  const [prevX, prevY] = path[index - 1];
  const [nextX, nextY] = path[index + 1];
  return (x - prevX) * (nextY - y) !== (y - prevY) * (nextX - x);
})));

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

function matrixLight(x: number, y: number, lights: MatrixLight[]) {
  let localLight = 0;
  for (const light of lights) {
    const distance = Math.hypot(x - light.x, y - light.y);
    const fade = Math.max(0, Math.min(1, (light.radius - distance) / (light.radius * .73)));
    localLight = Math.max(localLight, light.strength * .46 * fade);
  }

  return localLight;
}

function drawTrace(
  context: CanvasRenderingContext2D,
  points: Position[],
  lightAt: LightAt,
  opacity: number,
  start = 0,
  end = points.length - 1,
) {
  let previous = points[start];
  let previousLight = lightAt(previous.x, previous.y);
  for (let index = start + 1; index <= end; index++) {
    const point = points[index];
    const currentLight = lightAt(point.x, point.y);
    const light = (previousLight + currentLight) / 2;
    if (light > .008) {
      context.globalAlpha = light * opacity;
      context.beginPath();
      context.moveTo(previous.x, previous.y);
      context.lineTo(point.x, point.y);
      context.stroke();
    }
    previous = point;
    previousLight = currentLight;
  }
}

function drawDot(context: CanvasRenderingContext2D, x: number, y: number, size: number, opacity: number, lightAt: LightAt) {
  const light = lightAt(x, y);
  if (light <= .008) return;
  context.globalAlpha = light * opacity;
  context.fillRect(x - size / 2, y - size / 2, size, size);
}

function drawSignalPulse(context: CanvasRenderingContext2D, path: Position[], head: number, lightAt: LightAt) {
  drawTrace(context, path, lightAt, .39, Math.max(0, head - 7), head);
  const { x, y } = path[head];
  drawDot(context, x, y, 2, .68, lightAt);
}

function drawBits(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  digitWidth: number,
  opacity: number,
  lightAt: LightAt,
) {
  for (let index = 0; index < text.length; index += 4) {
    const group = text.slice(index, index + 4);
    const left = x + index * digitWidth;
    const span = group.length * digitWidth;
    const light = (lightAt(left, y) + lightAt(left + span, y)) / 2;
    if (light <= .008) continue;

    context.globalAlpha = light * opacity;
    context.fillText(group, left, y);
  }
}

export function drawMatrix(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  pageLeft: number,
  pageTop: number,
  color: string,
  { changedBits, pulse, spotlight, movingSignals }: MatrixActivity,
) {
  context.clearRect(0, 0, width, height);
  if (!spotlight && !movingSignals.length) return;
  context.save();
  context.translate(-pageLeft, -pageTop);
  const lights: MatrixLight[] = [...movingSignals];
  if (spotlight) lights.push({ ...spotlight, radius: spotlightRadius });
  for (const { x, y, strength, radius } of lights) {
    const halo = context.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, color);
    halo.addColorStop(1, 'transparent');
    context.globalAlpha = strength * (radius === spotlightRadius ? .042 : .018);
    context.fillStyle = halo;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  context.fillStyle = color;
  context.strokeStyle = color;
  context.font = '9px ui-monospace, monospace';
  context.textBaseline = 'top';
  context.lineWidth = 1;
  const digitWidth = context.measureText('0').width;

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
      const nearLights = lights.filter(light => (x - light.x) ** 2 + (y - light.y) ** 2 < (light.radius + tileRadius) ** 2);
      if (!nearLights.length) continue;

      context.save();
      context.translate(left, top);
      const lightAt: LightAt = (x, y) => matrixLight(left + x, top + y, nearLights);

      const bitMask = changedBits.get(`${row}:${column}`) ?? 0;
      const bits = ((column * 79 ^ row * 157 ^ 0x39af ^ bitMask) & 0xffff).toString(2).padStart(16, '0');
      drawBits(context, bits.slice(0, 8), 10, 9, digitWidth, .38, lightAt);
      drawBits(context, bits.slice(8), 10 + 9 * digitWidth, 9, digitWidth, .38, lightAt);
      drawBits(context, bits.slice(4, 12), 55, 54, digitWidth, .25, lightAt);

      for (let index = 0; index < trackVertices.length; index++) {
        drawTrace(context, trackVertices[index], lightAt, index < trackSteps.length ? .22 : .14);
      }
      for (const path of pulsePaths) {
        const first = path[0];
        const last = path[path.length - 1];
        drawDot(context, first.x, first.y, 3, .34, lightAt);
        drawDot(context, last.x, last.y, 3, .34, lightAt);
      }

      for (let index = 0; index < 10; index++) {
        const x = 11.5 + index % 5 * 5;
        const y = 48.5 + Math.floor(index / 5) * 5;
        drawDot(context, x, y, 3, bits[index + 4] === '1' ? .37 : .13, lightAt);
      }

      if (pulse?.row === row && pulse.column === column) {
        const path = pulsePaths[pulse.traceIndex];
        const head = Math.round(pulse.progress * (path.length - 1));
        drawSignalPulse(context, path, head, lightAt);
      }
      context.restore();
    }
  }
  for (const moving of movingSignals) {
    const lightAt: LightAt = () => moving.strength * .46;
    drawSignalPulse(context, moving.signal.path, Math.round(moving.distance), lightAt);
  }
  context.restore();
}
