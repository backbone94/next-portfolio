'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { ASK_PATH } from '../content/site';
import { startJunTransition } from '../lib/junTransition';

export default function AskPageLink({ children, className }: { children: ReactNode; className: string }) {
  const router = useRouter();

  return (
    <Link
      href={ASK_PATH}
      prefetch={true}
      aria-labelledby="ask-title"
      aria-describedby="ask-hook"
      className={className}
      onNavigate={(event) => {
        if (document.documentElement.dataset.askTransition === 'ask' ||
            startJunTransition('ask', () => router.push(ASK_PATH))) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </Link>
  );
}
