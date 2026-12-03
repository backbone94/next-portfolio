import type { Wave } from './cursorMatrix';

type FilterStage = { image: SVGFEImageElement; displacement: SVGFEDisplacementMapElement };
type Surface = {
  filter: SVGFilterElement;
  neutral: SVGFEFloodElement;
  stages: FilterStage[];
  width: number;
  height: number;
};

const svgNamespace = 'http://www.w3.org/2000/svg';
const targetSelector = '[data-screen-ripple], [data-screen-ripple-children] > *';
const fieldExtent = 1.25;
const trailingWidth = .32;
const filterPadding = 20;
let filterId = 0;
let fieldImage: string | null = null;

function createFieldImage() {
  const canvas = document.createElement('canvas');
  const size = 192;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const image = context.createImageData(size, size);
  // 빨강과 초록에 각 픽셀을 가로와 세로로 얼마나 밀지 기록한다.
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = ((column + .5) / size * 2 - 1) * fieldExtent;
      const y = ((row + .5) / size * 2 - 1) * fieldExtent;
      const distance = Math.hypot(x, y);
      const phase = distance - 1;
      const edge = phase / (phase < 0 ? trailingWidth : fieldExtent - 1);
      if (Math.abs(edge) >= 1) continue;

      const falloff = (1 - edge * edge) ** 2;
      const angle = phase * 24;
      const push = .62 * Math.sin(angle) * falloff / distance;
      const lift = Math.cos(angle) * falloff;
      const index = (row * size + column) * 4;
      image.data[index] = 128 - 94 * x * push;
      image.data[index + 1] = 128 + 94 * (lift - y * push);
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function createSurface(defs: SVGDefsElement): Surface {
  const filter = document.createElementNS(svgNamespace, 'filter');
  filter.id = `screen-ripple-${++filterId}`;
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  filter.setAttribute('x', String(-filterPadding));
  filter.setAttribute('y', String(-filterPadding));

  const neutral = document.createElementNS(svgNamespace, 'feFlood');
  neutral.setAttribute('flood-color', '#808080');
  neutral.setAttribute('result', 'neutral');
  filter.append(neutral);
  defs.append(filter);
  return { filter, neutral, stages: [], width: 0, height: 0 };
}

function setStageCount(surface: Surface, count: number, href: string) {
  if (surface.stages.length === count) return;
  surface.filter.replaceChildren(surface.neutral);
  surface.stages = Array.from({ length: count }, (_, index) => {
    const image = document.createElementNS(svgNamespace, 'feImage');
    image.setAttribute('href', href);
    image.setAttribute('preserveAspectRatio', 'none');
    image.setAttribute('result', `wave${index}`);

    const map = document.createElementNS(svgNamespace, 'feComposite');
    map.setAttribute('in', `wave${index}`);
    map.setAttribute('in2', 'neutral');
    map.setAttribute('operator', 'over');
    map.setAttribute('result', `field${index}`);

    const displacement = document.createElementNS(svgNamespace, 'feDisplacementMap');
    displacement.setAttribute('in', index ? `refracted${index - 1}` : 'SourceGraphic');
    displacement.setAttribute('in2', `field${index}`);
    displacement.setAttribute('xChannelSelector', 'R');
    displacement.setAttribute('yChannelSelector', 'G');
    displacement.setAttribute('result', `refracted${index}`);
    surface.filter.append(image, map, displacement);
    return { image, displacement };
  });
}

export function createScreenRipple(defs: SVGDefsElement) {
  const surfaces = new Map<HTMLElement, Surface>();
  let targets: { element: HTMLElement; rect: DOMRect }[] | null = null;

  const remove = (element: HTMLElement, surface: Surface) => {
    element.removeAttribute('data-screen-ripple-active');
    element.style.removeProperty('--screen-ripple-filter');
    surface.filter.remove();
    surfaces.delete(element);
  };

  const clear = () => {
    for (const [element, surface] of surfaces) remove(element, surface);
    targets = null;
  };

  const invalidate = () => { targets = null; };

  const paint = (waves: Wave[], width: number, height: number, scrollX: number, scrollY: number) => {
    if (!waves.length) {
      clear();
      return;
    }

    fieldImage ??= createFieldImage();
    if (!fieldImage) return;
    targets ??= Array.from(document.querySelectorAll<HTMLElement>(targetSelector))
      .map(element => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ rect }) => rect.width && rect.height && rect.bottom > 0 && rect.top < height &&
        rect.right > 0 && rect.left < width);

    const retained = new Set<HTMLElement>();
    for (const { element, rect } of targets) {
      if (!element.isConnected) continue;
      const active = waves.filter(wave => {
        const x = wave.x - scrollX;
        const y = wave.y - scrollY;
        const near = Math.hypot(Math.max(rect.left - x, x - rect.right, 0), Math.max(rect.top - y, y - rect.bottom, 0));
        const far = Math.hypot(Math.max(Math.abs(x - rect.left), Math.abs(x - rect.right)),
          Math.max(Math.abs(y - rect.top), Math.abs(y - rect.bottom)));
        return wave.strength > .003 && near < wave.radius * fieldExtent && far > wave.radius * (1 - trailingWidth);
      });
      if (!active.length) continue;

      const surface = surfaces.get(element) ?? createSurface(defs);
      surfaces.set(element, surface);
      retained.add(element);
      if (surface.width !== rect.width || surface.height !== rect.height) {
        surface.width = rect.width;
        surface.height = rect.height;
        surface.filter.setAttribute('width', String(rect.width + filterPadding * 2));
        surface.filter.setAttribute('height', String(rect.height + filterPadding * 2));
      }
      setStageCount(surface, active.length, fieldImage);

      active.forEach((wave, index) => {
        const { image, displacement } = surface.stages[index];
        const outer = wave.radius * fieldExtent;
        const diameter = (outer * 2).toFixed(2);
        image.setAttribute('x', (wave.x - scrollX - rect.left - outer).toFixed(2));
        image.setAttribute('y', (wave.y - scrollY - rect.top - outer).toFixed(2));
        image.setAttribute('width', diameter);
        image.setAttribute('height', diameter);
        displacement.setAttribute('scale', (wave.strength * 145).toFixed(2));
      });

      if (!element.hasAttribute('data-screen-ripple-active')) {
        element.style.setProperty('--screen-ripple-filter', `url("#${surface.filter.id}")`);
        element.setAttribute('data-screen-ripple-active', '');
      }
    }

    for (const [element, surface] of surfaces) {
      if (!retained.has(element)) remove(element, surface);
    }
  };

  return { paint, invalidate, clear };
}
