import Link from 'next/link';
import { RESUME_URL } from '../content/site';
import ThemeToggle from './ThemeToggle';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b-2 border-border bg-bg">
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between gap-3 px-4 md:px-8" data-screen-ripple>
        <Link href="/" className="pixel-brand font-bold whitespace-nowrap text-[1.05rem] hover:text-accent sm:text-xl">
          leejj.dev
        </Link>
        <nav aria-label="포트폴리오 메뉴" className="font-bold flex shrink-0 items-center gap-2.5 text-xs sm:gap-3 sm:text-sm">
          <a
            href={RESUME_URL}
            target="_blank"
            rel="noreferrer"
            className="pixel-button inline-flex min-h-10 items-center whitespace-nowrap px-2.5 sm:px-3"
          >
            이력서
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
