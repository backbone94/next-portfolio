export type JunPose = {
  elapsed: number;
  blinkAt: number;
  blinkNumber: number;
  nodAge: number;
  lookX: number;
  lookY: number;
  headLookX: number;
  headLookY: number;
};

export type JunBounds = Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>;

type JunFrame = {
  canvas: HTMLCanvasElement;
  still: HTMLCanvasElement;
  pose: JunPose;
  start: (getBounds: () => JunBounds) => void;
  finish: () => void;
};

const captures = new WeakMap<Element, () => JunFrame | undefined>();
const arrivals = new WeakMap<Element, JunPose>();

export function registerJunCapture(stage: Element, capture: () => JunFrame | undefined) {
  captures.set(stage, capture);
  return () => captures.delete(stage);
}

export function captureJunFrame(source: Element) {
  const stage = source.querySelector('[data-jun3d="ready"]');
  if (stage) return captures.get(stage)?.();
}

export function showJunArrival(destination: Element, { canvas, still, pose }: JunFrame) {
  const arrival = destination.querySelector('.jun-arrival-frame');
  if (!arrival) return false;
  arrival.replaceChildren(canvas, still);
  arrivals.set(destination, pose);
  return true;
}

export function getJunArrivalPose(destination: Element) {
  return arrivals.get(destination);
}

export function clearJunArrival(destination: Element) {
  destination.querySelector('.jun-arrival-frame')?.replaceChildren();
  arrivals.delete(destination);
}
