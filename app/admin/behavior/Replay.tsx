'use client';

import { useEffect, useState } from 'react';
import type { BehaviorEvent, Viewport } from '@/app/lib/behavior';
import ReplayPage from './ReplayPage';

const LABEL = { click: '클릭', move: '마우스 이동', scroll: '스크롤' };

export default function Replay({ events, path, title, viewport }: {
  events: BehaviorEvent[];
  path: string | null;
  title: string;
  viewport: Viewport;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = events.length - 1;

  useEffect(() => {
    if (!playing || index >= last) return;
    const timer = window.setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 === last) setPlaying(false);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [index, last, playing]);

  const event = events.at(index);
  const points = events.slice(Math.max(0, index - 12), index + 1);
  const scroll = events.slice(0, index + 1).findLast((event) => event[1] === 'scroll');

  return (
    <div className="max-w-2xl rounded-xl border bg-surface-2 p-4 sm:p-5">
      {event ? (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button type="button" disabled={last === 0} className="rounded-md border px-3 py-2 font-medium hover:text-accent disabled:opacity-50" onClick={() => {
              if (!playing && index === last) setIndex(0);
              setPlaying(!playing);
            }}>
              {playing ? '일시정지' : '재생'}
            </button>
            <input aria-label="기록 순서" className="min-w-28 flex-1 accent-accent" type="range" min={0} max={last} value={index} disabled={last === 0} onChange={(event) => {
              setPlaying(false);
              setIndex(Number(event.target.value));
            }} />
            <span className="tabular-nums text-muted">{index + 1}/{events.length}</span>
          </div>
          <p className="mb-4 mt-2 text-sm tabular-nums text-muted">
            {event[0]}초, {LABEL[event[1]]}{event[1] === 'scroll' ? ` 깊이 ${event[3]}%` : ` 가로 ${event[2]}%, 세로 ${event[3]}%`}
          </p>
        </>
      ) : <p className="mb-4 text-sm text-muted">이 페이지에서 기록한 클릭, 스크롤, 마우스 이동이 없습니다.</p>}
      {path ? <ReplayPage path={path} title={title} viewport={viewport} points={points} scrollDepth={scroll?.[3]} /> : (
        <p className="rounded-lg border p-4 text-sm text-muted">이 페이지는 현재 사이트에서 열 수 없습니다.</p>
      )}
    </div>
  );
}
