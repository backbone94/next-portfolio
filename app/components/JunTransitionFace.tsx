'use client';

import { useEffect, useState, type RefObject } from 'react';
import { animateJunBack, type JunPage } from '../lib/junTransition';
import { getAskTransition } from '../lib/motion';
import JunFace from './JunFace';

export default function JunTransitionFace({
  page, greetingCount, inputRef,
}: { page: JunPage; greetingCount?: number; inputRef?: RefObject<HTMLInputElement | null> }) {
  const [live, setLive] = useState(false);

  useEffect(() => {
    let canceled = false;
    let frame = 0;
    // 이동 중에는 출발 화면의 얼굴을 그리고, 도착한 뒤 이 화면의 WebGL을 준비한다.
    void Promise.resolve(getAskTransition()).then(() => {
      if (!canceled) frame = requestAnimationFrame(() => setLive(true));
    });
    return () => {
      canceled = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (page === 'ask') return animateJunBack();
  }, [page]);

  return (
    <span className="jun-transition-face" data-jun-page={page}>
      <JunFace greetingCount={greetingCount} inputRef={inputRef} live={live} />
      <span className="jun-arrival-frame" aria-hidden="true" />
    </span>
  );
}
