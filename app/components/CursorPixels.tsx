'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { drawMatrix, findTrace, rippleDuration, rippleFrame, type Position, type Ripple, type TraceLocation } from './cursorMatrix';
import { createScreenRipple } from './screenRipple';

type ActiveSignal = TraceLocation & { startedAt: number };

const signalDuration = 420;
const clickTarget = 'a[href], button, summary, [role="button"], [role="link"]';
const nonTextTarget = `${clickTarget}, input, textarea, select, audio, video, [contenteditable], [role="slider"], [aria-hidden="true"], .select-none`;
const nonBackgroundTarget = `${nonTextTarget}, form, label, img, svg, canvas, iframe, .pixel-panel`;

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

export default function CursorPixels() {
  const pathname = usePathname();
  const isPortfolioPage = pathname === '/' || pathname === '/ask' || pathname.startsWith('/projects/');
  const backgroundPage = pathname === '/ask' ? '/' : pathname;
  const layerRef = useRef<HTMLCanvasElement>(null);
  const sparkRef = useRef<HTMLSpanElement>(null);
  const filtersRef = useRef<SVGDefsElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const spark = sparkRef.current;
    const filters = filtersRef.current;
    if (!isPortfolioPage || !layer || !spark || !filters) return;

    const context = layer.getContext('2d');
    if (!context) return;

    const screenRipple = createScreenRipple(filters);
    const desktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const forcedColors = window.matchMedia('(forced-colors: active)');
    const allowsMotion = () => !reducedMotion.matches && !forcedColors.matches;
    const hasSpotlight = () => desktopPointer.matches && allowsMotion();
    let width = 0;
    let height = 0;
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
    let ripples: Ripple[] = [];
    const textRange = document.createRange();
    const changedBits = new Map<string, number>();

    const setTextTarget = (target: Element | null) => {
      if (target === textTarget) return;
      textTarget?.removeAttribute('data-portfolio-text-hover');
      textTarget = target;
      textTarget?.setAttribute('data-portfolio-text-hover', '');
    };

    const schedulePaint = () => {
      if (!allowsMotion() || !width || !height || frame !== null) return;
      frame = requestAnimationFrame(time => {
        frame = null;
        ripples = ripples.filter(ripple => time - ripple.startedAt < rippleDuration);
        if (!pointer && !ripples.length) {
          screenRipple.clear();
          context.clearRect(0, 0, width, height);
          return;
        }
        if (pointer && cursorNeedsSync) {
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

        let settled = true;
        if (pointer) {
          const follow = 1 - Math.exp(-elapsed / 62);
          const current = center ?? pointer;
          center = {
            x: current.x + (pointer.x - current.x) * follow,
            y: current.y + (pointer.y - current.y) * follow,
          };
          strength += (1 - strength) * (1 - Math.exp(-elapsed / 92));
          settled = Math.hypot(pointer.x - center.x, pointer.y - center.y) < .2 && strength > .995;
          if (settled) {
            center = pointer;
            strength = 1;
            previousTime = null;
          }
        }

        const { scrollX, scrollY } = window;
        const spotlight = center && { x: center.x + scrollX, y: center.y + scrollY, strength };
        const reach = Math.min(800, Math.max(360, Math.max(width, height) * .58));
        const waves = ripples.map(ripple => rippleFrame(ripple, time, reach));
        const pulse = signal && { ...signal, progress: (time - signal.startedAt) / signalDuration };
        drawMatrix(context, width, height, scrollX, scrollY, color, { changedBits, pulse, spotlight, waves });
        screenRipple.paint(waves, width, height, scrollX, scrollY);
        if (!settled || signal || ripples.length) schedulePaint();
      });
    };

    const repaint = () => {
      cursorNeedsSync = true;
      schedulePaint();
    };

    const viewportChanged = () => {
      screenRipple.invalidate();
      repaint();
    };

    const move = (event: PointerEvent) => {
      if (!hasSpotlight() || event.pointerType !== 'mouse') return;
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
      if (!hasSpotlight() || event.pointerType !== 'mouse' || event.button !== 0 || !(event.target instanceof Element)) return;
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

    const clickBackground = (event: MouseEvent) => {
      if (!allowsMotion() || event.button !== 0 || event.detail === 0) return;
      if (!(event.target instanceof Element)) return;

      const point = { x: event.clientX, y: event.clientY };
      if (event.defaultPrevented || event.target.closest(nonBackgroundTarget) ||
          document.getSelection()?.isCollapsed === false || selectableTextTarget(point, textRange)) return;

      ripples = [...ripples.slice(-3), {
        x: point.x + window.scrollX,
        y: point.y + window.scrollY,
        startedAt: performance.now(),
      }];
      screenRipple.invalidate();
      schedulePaint();
    };

    const hideCursor = () => {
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
      if (ripples.length) schedulePaint();
      else {
        screenRipple.clear();
        context.clearRect(0, 0, width, height);
      }
    };

    const leave = (event: PointerEvent) => {
      if (event.relatedTarget === null && pointer) hideCursor();
    };

    const syncColor = () => {
      color = getComputedStyle(layer).color;
      repaint();
    };

    const resize = () => {
      const desktopEnabled = hasSpotlight();
      document.body.toggleAttribute('data-portfolio-pointer', desktopEnabled);
      if (!desktopEnabled) hideCursor();
      if (!allowsMotion()) return;

      width = layer.clientWidth;
      height = layer.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(4_000_000 / (width * height)));
      const pixelWidth = Math.round(width * scale);
      const pixelHeight = Math.round(height * scale);
      if (layer.width !== pixelWidth || layer.height !== pixelHeight) {
        layer.width = pixelWidth;
        layer.height = pixelHeight;
      }
      context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
      screenRipple.invalidate();
      syncColor();
    };

    const preferencesChanged = () => {
      if (!allowsMotion()) ripples = [];
      resize();
    };

    const theme = new MutationObserver(syncColor);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme', 'data-system-dark'] });
    resize();

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', press, { passive: true });
    window.addEventListener('click', clickBackground, { passive: true });
    window.addEventListener('pointerout', leave);
    window.addEventListener('blur', hideCursor);
    window.addEventListener('scroll', viewportChanged, { capture: true, passive: true });
    window.addEventListener('resize', resize);
    desktopPointer.addEventListener('change', preferencesChanged);
    reducedMotion.addEventListener('change', preferencesChanged);
    forcedColors.addEventListener('change', preferencesChanged);
    return () => {
      theme.disconnect();
      ripples = [];
      hideCursor();
      document.body.removeAttribute('data-portfolio-pointer');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('click', clickBackground);
      window.removeEventListener('pointerout', leave);
      window.removeEventListener('blur', hideCursor);
      window.removeEventListener('scroll', viewportChanged, true);
      window.removeEventListener('resize', resize);
      desktopPointer.removeEventListener('change', preferencesChanged);
      reducedMotion.removeEventListener('change', preferencesChanged);
      forcedColors.removeEventListener('change', preferencesChanged);
    };
  }, [isPortfolioPage, backgroundPage]);

  if (!isPortfolioPage) return null;
  return (
    <>
      <canvas ref={layerRef} className="cursor-pixels" aria-hidden="true" />
      <span ref={sparkRef} className="cursor-spark" aria-hidden="true" />
      <svg className="screen-ripple-definitions" width="0" height="0" aria-hidden="true" focusable="false">
        <defs ref={filtersRef} />
      </svg>
    </>
  );
}
