'use client';

import dynamic from 'next/dynamic';
import type { RefObject } from 'react';
import styles from './RobotGuide.module.css';

const RobotThree = dynamic(() => import('./RobotThree'), { ssr: false });

export default function JunFace({
  greetingCount = 0, inputRef, live = true,
}: { greetingCount?: number; inputRef?: RefObject<HTMLInputElement | null>; live?: boolean }) {
  return (
    <>
      {live && <RobotThree greetingCount={greetingCount} inputRef={inputRef} />}
      <span aria-hidden className={styles.fallback} />
    </>
  );
}
