import { circuitTracks, tileHeight, tileWidth, trackSteps } from './circuitTracks';
import type { Position } from './cursorMatrix';

type Tile = { row: number; column: number };
type CircuitEntry = Tile & { track: number; pointIndex: number };
type CircuitSignal = {
  path: Position[];
  speed: number;
  delay: number;
  duration: number;
  radius: number;
  intensity: number;
};

export type SignalBurst = { startedAt: number; lifetime: number; signals: CircuitSignal[] };
export type MovingSignal = Position & { strength: number; radius: number; signal: CircuitSignal; distance: number };

const speedMultiplier = 1.15;

function between(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function findCircuitEntry(point: Position): CircuitEntry {
  const column = Math.floor(point.x / tileWidth);
  const row = Math.floor(point.y / tileHeight);
  const x = point.x - column * tileWidth - .5;
  const y = point.y - row * tileHeight - .5;
  let nearest = Infinity;
  let entry = { row, column, track: 0, pointIndex: 0 };
  circuitTracks.forEach((path, track) => {
    path.forEach(([px, py], pointIndex) => {
      const distance = (x - px) ** 2 + (y - py) ** 2;
      if (distance >= nearest) return;
      nearest = distance;
      entry = { row, column, track, pointIndex };
    });
  });
  return entry;
}

function appendTrack(path: Position[], tile: Tile, track: number, outward: boolean, start?: number) {
  const points = circuitTracks[track];
  const step = outward ? 1 : -1;
  const left = tile.column * tileWidth + .5;
  const top = tile.row * tileHeight + .5;
  for (let index = start ?? (outward ? 0 : points.length - 1); index >= 0 && index < points.length; index += step) {
    const [x, y] = points[index];
    const point = { x: left + x, y: top + y };
    const previous = path[path.length - 1];
    if (!previous || previous.x !== point.x || previous.y !== point.y) path.push(point);
  }
}

function crossTile(path: Position[], tile: Tile, track: number, start?: number) {
  appendTrack(path, tile, track, true, start);
  const port = track % trackSteps.length;
  const step = trackSteps[port];
  tile.column += step.column;
  tile.row += step.row;
  appendTrack(path, tile, track - port + step.opposite, false);
}

function routeSignal(entry: CircuitEntry, target: Tile) {
  const tile = { row: entry.row, column: entry.column };
  const path: Position[] = [];
  const step = trackSteps[entry.track % trackSteps.length];
  const towardTarget = step.column * (target.column - tile.column) + step.row * (target.row - tile.row) > 0;
  if (towardTarget) crossTile(path, tile, entry.track, entry.pointIndex);
  else appendTrack(path, tile, entry.track, false, entry.pointIndex);

  const straightBias = between(.62, .88);
  let previousHorizontal: boolean | null = null;
  while (tile.row !== target.row || tile.column !== target.column) {
    const dx = target.column - tile.column;
    const dy = target.row - tile.row;
    const horizontal: boolean = dy === 0 || (dx !== 0 && (
      previousHorizontal !== null && Math.random() < .8
        ? previousHorizontal
        : Math.random() * (Math.abs(dx) + Math.abs(dy)) < Math.abs(dx)
    ));
    const port = horizontal ? (dx < 0 ? 0 : 1) : (dy < 0 ? 2 : 3);
    const track = Math.random() < straightBias ? port + trackSteps.length : port;
    crossTile(path, tile, track);
    previousHorizontal = horizontal;
  }
  return path;
}

export function createSignalBurst(origin: Position, reach: number, startedAt: number): SignalBurst {
  const entry = findCircuitEntry(origin);
  const count = Math.floor(between(4, 6));
  const startAngle = between(0, 2 * Math.PI);
  const signals = Array.from({ length: count }, (_, index) => {
    const angle = startAngle + (index + between(-.32, .32)) * 2 * Math.PI / count;
    const distance = reach * between(.34, .71);
    const path = routeSignal(entry, {
      column: entry.column + Math.round(Math.cos(angle) * distance / tileWidth),
      row: entry.row + Math.round(Math.sin(angle) * distance / tileHeight),
    });
    const speed = between(.16, .28) * speedMultiplier;
    return {
      path,
      speed,
      delay: index === 0 ? 0 : between(25, 235),
      duration: Math.min((path.length - 1) / speed, between(1850, 2450) / speedMultiplier),
      radius: between(75, 100),
      intensity: between(.73, 1),
    };
  });
  return { startedAt, lifetime: Math.max(...signals.map(signal => signal.delay + signal.duration)), signals };
}

export function sampleCircuitSignals(
  bursts: SignalBurst[],
  time: number,
  pageLeft: number,
  pageTop: number,
  width: number,
  height: number,
): MovingSignal[] {
  const moving: MovingSignal[] = [];
  for (const burst of bursts) {
    for (const signal of burst.signals) {
      const age = time - burst.startedAt - signal.delay;
      if (age <= 0 || age >= signal.duration) continue;

      const distance = Math.min(age * signal.speed, signal.path.length - 1);
      const index = Math.min(Math.floor(distance), signal.path.length - 2);
      const progress = distance - index;
      const from = signal.path[index];
      const to = signal.path[index + 1];
      const x = from.x + (to.x - from.x) * progress;
      const y = from.y + (to.y - from.y) * progress;
      const { radius } = signal;
      if (x + radius < pageLeft || x - radius > pageLeft + width ||
          y + radius < pageTop || y - radius > pageTop + height) continue;

      const strength = signal.intensity * Math.min(1, age / 110, (signal.duration - age) / 390);
      moving.push({ x, y, strength, radius, signal, distance });
    }
  }
  return moving;
}
