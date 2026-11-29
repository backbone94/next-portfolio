'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { REPLAY_FRAME_NAME, type BehaviorEvent, type Viewport } from '@/app/lib/behavior';

const SIZE: Record<Viewport, { width: number; height: number }> = {
  narrow: { width: 390, height: 844 },
  wide: { width: 1440, height: 900 },
};

export default function ReplayPage({ path, title, viewport, points, scrollDepth }: {
  path: string;
  title: string;
  viewport: Viewport;
  points: BehaviorEvent[];
  scrollDepth?: number;
}) {
  const { width, height } = SIZE[viewport];
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const pageObserver = useRef<ResizeObserver>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const scale = availableWidth / width;

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry.contentRect.width));
    observer.observe(element);
    return () => {
      observer.disconnect();
      pageObserver.current?.disconnect();
    };
  }, []);

  function onFrameLoad() {
    pageObserver.current?.disconnect();
    const document = frame.current?.contentDocument;
    if (!document?.body || document.URL === 'about:blank') {
      setPageHeight(0);
      setUnavailable(true);
      return;
    }
    setUnavailable(false);
    const measure = () => setPageHeight(document.documentElement.scrollHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    observer.observe(document.body);
    pageObserver.current = observer;
    measure();
  }

  // 스크롤 기록에는 방문 당시 화면 아래쪽이 닿은 지점이 들어 있다.
  const active = points.at(-1);
  let top = scrollDepth == null ? 0 : (scrollDepth / 100) * pageHeight - height;
  if (active && active[1] !== 'scroll') {
    const pointY = (active[3] / 100) * pageHeight;
    // 화면 크기가 달라서 현재 점이 프레임 밖에 있으면 그 점까지 이동한다.
    top = Math.min(Math.max(top, pointY - height + 12), pointY - 12);
  }
  top = Math.max(0, Math.min(top, pageHeight - height));

  useLayoutEffect(() => {
    if (pageHeight) frame.current?.contentWindow?.scrollTo({ top, behavior: 'instant' });
  }, [top, pageHeight]);

  return (
    <div className="rounded-lg border bg-surface p-2 sm:p-3">
      <div ref={box} className="relative mx-auto overflow-hidden rounded-md bg-bg" style={{ maxWidth: `min(${width}px, ${(75 * width) / height}svh)`, aspectRatio: `${width} / ${height}` }}>
        <div inert aria-hidden="true" className="pointer-events-none absolute inset-0">
          <iframe ref={frame} src={path} name={REPLAY_FRAME_NAME} title={`${title} 미리보기`} referrerPolicy="no-referrer" tabIndex={-1} onLoad={onFrameLoad} className="absolute left-0 top-0 max-w-none origin-top-left border-0" style={{ width, height, transform: `scale(${scale})` }} />
          {pageHeight > 0 && points.map(([, type, x, y], index) => {
            const offset = (y / 100) * pageHeight - top;
            if (type === 'scroll' || offset < 0 || offset > height) return null;
            const latest = index === points.length - 1;
            return (
              <span key={index} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-orange-600 shadow-[0_0_0_2px_#1a130d]" style={{
                left: `clamp(6px, ${x}%, calc(100% - 6px))`,
                top: `clamp(6px, ${(offset / height) * 100}%, calc(100% - 6px))`,
                width: type === 'click' && latest ? 16 : 9,
                height: type === 'click' && latest ? 16 : 9,
                opacity: latest ? 1 : 0.3 + 0.5 * (index + 1) / points.length,
              }} />
            );
          })}
        </div>
        {pageHeight === 0 && <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted" role="status">{unavailable ? '미리보기를 불러올 수 없습니다.' : '페이지 미리보기를 불러오는 중입니다.'}</p>}
      </div>
    </div>
  );
}
