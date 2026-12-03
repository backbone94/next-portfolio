export const tileWidth = 112;
export const tileHeight = 80;

const hub = [56, 42];
const traces = [
  [[10, 28], [30, 28], [30, 39], [49, 39]],
  [[101, 32], [85, 32], [85, 42], [66, 42]],
  [[10, 69], [37, 69], [37, 60], [47, 60]],
];

function pixelsAlong(points: number[][]) {
  const path = [points[0]];
  for (let index = 1; index < points.length; index++) {
    const [x, y] = points[index - 1];
    const [endX, endY] = points[index];
    const length = Math.abs(endX - x) + Math.abs(endY - y);
    for (let step = 1; step <= length; step++) {
      path.push([x + Math.sign(endX - x) * step, y + Math.sign(endY - y) * step]);
    }
  }
  return path;
}

export const tracePaths = traces.map(pixelsAlong);
export const trackSteps = [
  { column: -1, row: 0, opposite: 1 },
  { column: 1, row: 0, opposite: 0 },
  { column: 0, row: -1, opposite: 3 },
  { column: 0, row: 1, opposite: 2 },
];

// 맞은편 포트의 끝 좌표를 같은 높이와 너비에 둬 옆 타일의 회로와 연결한다.
export const circuitTracks = [
  [hub, [49, 42], ...traces[0].slice().reverse(), [0, 28]],
  [hub, ...traces[1].slice().reverse(), [107, 32], [107, 28], [tileWidth, 28]],
  [hub, [56, 22], [39, 22], [39, 16], [20, 16], [20, 0]],
  [hub, [56, 53], [47, 53], ...traces[2].slice().reverse(), [10, 75], [20, 75], [20, tileHeight]],
  [hub, [0, 42]],
  [hub, [tileWidth, 42]],
  [hub, [56, 0]],
  [hub, [56, tileHeight]],
].map(pixelsAlong);
