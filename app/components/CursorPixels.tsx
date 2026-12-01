'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

type Position = { x: number; y: number };
type TraceLocation = { row: number; column: number; traceIndex: number };
type ActiveSignal = TraceLocation & { startedAt: number };
type MatrixActivity = {
  changedBits: ReadonlyMap<string, number>;
  pulse: (TraceLocation & { progress: number }) | null;
};

const tileWidth = 112;
const tileHeight = 80;
const signalDuration = 420;
const clickTarget = 'a[href], button, [role="button"], [role="link"]';
const nonTextTarget = `${clickTarget}, input, textarea, select, audio, video, [contenteditable], [role="slider"], [aria-hidden="true"], .select-none`;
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

function selectableTextTarget({ x, y }: Position, range: Range) {
  const target = document.elementFromPoint(x, y);
  if (!target || target.closest(nonTextTarget)) return null;

  const caretDocument = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
  };
  const node = caretDocument.caretPositionFromPoint?.(x, y)?.offsetNode
    ?? document.caretRangeFromPoint?.(x, y)?.startContainer;
  if (!(node instanceof Text) || !target.contains(node)) return null;

  const parent = node.parentElement;
  if (!parent || parent.closest(nonTextTarget) || getComputedStyle(parent).userSelect === 'none') return null;

  // 빈 곳에서도 브라우저가 가장 가까운 글자를 돌려주므로, 줄마다 글자가 놓인 범위를 확인한다.
  range.selectNodeContents(node);
  for (const rect of range.getClientRects()) {
    if (x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom) return target;
  }
  return null;
}

function findTrace(point: Position): TraceLocation | null {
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

function drawPulse(
  context: CanvasRenderingContext2D,
  traceIndex: number,
  left: number,
  top: number,
  progress: number,
  strength: number,
) {
  const path = tracePaths[traceIndex];
  const head = Math.round(progress * (path.length - 1));
  const tail = Math.max(0, head - 7);
  const [tailX, tailY] = path[tail];

  context.globalAlpha = strength * .39;
  context.beginPath();
  context.moveTo(left + tailX + .5, top + tailY + .5);
  for (let index = tail + 1; index <= head; index++) {
    const [x, y] = path[index];
    context.lineTo(left + x + .5, top + y + .5);
  }
  context.stroke();

  const [x, y] = path[head];
  context.globalAlpha = strength * .68;
  context.fillRect(left + x - .5, top + y - .5, 2, 2);
}

function drawMatrix(
  context: CanvasRenderingContext2D,
  size: number,
  pageLeft: number,
  pageTop: number,
  color: string,
  strength: number,
  { changedBits, pulse }: MatrixActivity,
) {
  const firstColumn = Math.floor(pageLeft / tileWidth);
  const firstRow = Math.floor(pageTop / tileHeight);
  const endColumn = Math.ceil((pageLeft + size) / tileWidth);
  const endRow = Math.ceil((pageTop + size) / tileHeight);

  context.clearRect(0, 0, size, size);
  context.save();
  context.fillStyle = color;
  context.strokeStyle = color;
  context.font = '9px ui-monospace, monospace';
  context.textBaseline = 'top';
  context.lineWidth = 1;

  for (let row = firstRow; row < endRow; row++) {
    for (let column = firstColumn; column < endColumn; column++) {
      const left = column * tileWidth - pageLeft;
      const top = row * tileHeight - pageTop;
      const bitMask = changedBits.get(`${row}:${column}`) ?? 0;
      const bits = ((column * 79 ^ row * 157 ^ 0x39af ^ bitMask) & 0xffff).toString(2).padStart(16, '0');

      context.globalAlpha = strength * .38;
      context.fillText(`${bits.slice(0, 8)} ${bits.slice(8)}`, left + 10, top + 9);
      context.globalAlpha = strength * .25;
      context.fillText(bits.slice(4, 12), left + 55, top + 54);

      for (const trace of traces) {
        const [[startX, startY], ...points] = trace;
        const [endX, endY] = points[points.length - 1];
        context.globalAlpha = strength * .19;
        context.beginPath();
        context.moveTo(left + startX + .5, top + startY + .5);
        for (const [x, y] of points) context.lineTo(left + x + .5, top + y + .5);
        context.stroke();

        context.globalAlpha = strength * .34;
        context.fillRect(left + startX - 1, top + startY - 1, 3, 3);
        context.fillRect(left + endX - 1, top + endY - 1, 3, 3);
      }

      for (let index = 0; index < 10; index++) {
        context.globalAlpha = strength * (bits[index + 4] === '1' ? .37 : .13);
        context.fillRect(left + 10 + index % 5 * 5, top + 47 + Math.floor(index / 5) * 5, 3, 3);
      }

      if (pulse?.row === row && pulse.column === column) {
        drawPulse(context, pulse.traceIndex, left, top, pulse.progress, strength);
      }
    }
  }
  context.restore();
}

export default function CursorPixels() {
  const pathname = usePathname();
  const isPortfolioPage = pathname === '/' || pathname === '/ask' || pathname.startsWith('/projects/');
  const layerRef = useRef<HTMLCanvasElement>(null);
  const sparkRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const spark = sparkRef.current;
    if (!isPortfolioPage || !layer || !spark) return;

    const context = layer.getContext('2d');
    if (!context) return;

    const desktopMotion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const forcedColors = window.matchMedia('(forced-colors: active)');
    const canAnimate = () => desktopMotion.matches && !forcedColors.matches;
    let size = 0;
    let color = '';
    let pointer: Position | null = null;
    let center: Position | null = null;
    let strength = 0;
    let frame: number | null = null;
    let previousTime: number | null = null;
    let signal: ActiveSignal | null = null;
    let queuedTrace: TraceLocation | null = null;
    let lastSignalPosition: Position | null = null;
    let sparkAnimation: Animation | null = null;
    let cursorNeedsSync = false;
    let textTarget: Element | null = null;
    const textRange = document.createRange();
    const changedBits = new Map<string, number>();

    const setTextTarget = (target: Element | null) => {
      if (target === textTarget) return;
      textTarget?.removeAttribute('data-portfolio-text-hover');
      textTarget = target;
      textTarget?.setAttribute('data-portfolio-text-hover', '');
    };

    const schedulePaint = () => {
      if (!pointer || !size || frame !== null) return;
      frame = requestAnimationFrame(time => {
        frame = null;
        if (!pointer) return;
        if (cursorNeedsSync) {
          cursorNeedsSync = false;
          setTextTarget(selectableTextTarget(pointer, textRange));
        }

        const elapsed = previousTime === null ? 16 : Math.min(50, time - previousTime);
        previousTime = time;
        if (signal && time - signal.startedAt >= signalDuration) {
          const key = `${signal.row}:${signal.column}`;
          const bit = 1 << (4 + signal.traceIndex * 3);
          changedBits.set(key, (changedBits.get(key) ?? 0) ^ bit);
          signal = null;
        }
        if (!signal && queuedTrace) {
          signal = { ...queuedTrace, startedAt: time };
          queuedTrace = null;
        }

        const follow = 1 - Math.exp(-elapsed / 62);
        const current = center ?? pointer;
        center = {
          x: current.x + (pointer.x - current.x) * follow,
          y: current.y + (pointer.y - current.y) * follow,
        };
        strength += (1 - strength) * (1 - Math.exp(-elapsed / 92));

        const settled = Math.hypot(pointer.x - center.x, pointer.y - center.y) < .2 && strength > .995;
        if (settled) {
          center = pointer;
          strength = 1;
          previousTime = null;
        }

        const left = center.x - size / 2;
        const top = center.y - size / 2;
        const pulse = signal && { ...signal, progress: (time - signal.startedAt) / signalDuration };
        drawMatrix(context, size, left + window.scrollX, top + window.scrollY, color, strength, { changedBits, pulse });
        layer.style.transform = `translate3d(${left}px, ${top}px, 0)`;
        layer.toggleAttribute('data-active', true);
        if (!settled || signal) schedulePaint();
      });
    };

    const repaint = () => {
      cursorNeedsSync = true;
      schedulePaint();
    };

    const move = (event: PointerEvent) => {
      if (!canAnimate() || event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      const pagePosition = { x: pointer.x + window.scrollX, y: pointer.y + window.scrollY };
      if (!lastSignalPosition || Math.hypot(pagePosition.x - lastSignalPosition.x, pagePosition.y - lastSignalPosition.y) >= 18) {
        const trace = findTrace(pagePosition);
        if (trace) {
          queuedTrace = trace;
          lastSignalPosition = pagePosition;
        }
      }
      repaint();
    };

    const press = (event: PointerEvent) => {
      if (!canAnimate() || event.pointerType !== 'mouse' || event.button !== 0 || !(event.target instanceof Element)) return;
      const target = event.target.closest(clickTarget);
      if (!target || target.closest(':disabled, [aria-disabled="true"]')) return;

      sparkAnimation?.cancel();
      spark.style.left = `${event.clientX}px`;
      spark.style.top = `${event.clientY}px`;
      sparkAnimation = spark.animate([
        { opacity: .85, transform: 'translate(-50%, -50%) scale(.65)' },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(1.8)' },
      ], { duration: 280, easing: 'steps(6, end)' });
    };

    const hide = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      sparkAnimation?.cancel();
      sparkAnimation = null;
      pointer = null;
      cursorNeedsSync = false;
      setTextTarget(null);
      center = null;
      strength = 0;
      previousTime = null;
      signal = null;
      queuedTrace = null;
      lastSignalPosition = null;
      changedBits.clear();
      layer.removeAttribute('data-active');
    };

    const leave = (event: PointerEvent) => {
      if (event.relatedTarget === null) hide();
    };

    const syncColor = () => {
      color = getComputedStyle(layer).color;
      repaint();
    };

    const resize = () => {
      const enabled = canAnimate();
      document.body.toggleAttribute('data-portfolio-pointer', enabled);
      if (!enabled) {
        hide();
        return;
      }
      size = layer.offsetWidth;
      if (!size) return;

      const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, 2));
      if (layer.width !== pixels || layer.height !== pixels) {
        layer.width = pixels;
        layer.height = pixels;
      }
      const ratio = pixels / size;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      syncColor();
    };

    const theme = new MutationObserver(syncColor);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme', 'data-system-dark'] });
    resize();

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', press, { passive: true });
    window.addEventListener('pointerout', leave);
    window.addEventListener('blur', hide);
    window.addEventListener('scroll', repaint, { capture: true, passive: true });
    window.addEventListener('resize', resize);
    desktopMotion.addEventListener('change', resize);
    forcedColors.addEventListener('change', resize);
    return () => {
      theme.disconnect();
      hide();
      document.body.removeAttribute('data-portfolio-pointer');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerout', leave);
      window.removeEventListener('blur', hide);
      window.removeEventListener('scroll', repaint, true);
      window.removeEventListener('resize', resize);
      desktopMotion.removeEventListener('change', resize);
      forcedColors.removeEventListener('change', resize);
    };
  }, [isPortfolioPage]);

  if (!isPortfolioPage) return null;
  return (
    <>
      <canvas ref={layerRef} className="cursor-pixels" aria-hidden="true" />
      <span ref={sparkRef} className="cursor-spark" aria-hidden="true" />
    </>
  );
}
