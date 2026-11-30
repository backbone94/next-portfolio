import Link from 'next/link';
import { ASK, askHref } from './content/site';

/**
 * 기본 404는 사이트 밖에 있는 화면처럼 보인다 — 헤더도 푸터도 없고 영어 한 줄만
 * 남아 돌아갈 길이 없다. 주소를 잘못 쳤거나 예전 링크를 타고 온 사람이 여기서
 * 끊기지 않도록, 레이아웃 안에서 갈 곳을 준다.
 */
export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-shell flex-col justify-center px-5 pb-24 pt-14 md:px-8">
      <p className="font-bold text-accent" data-numeric>
        404
      </p>

      <h1 className="font-bold mt-3 text-[clamp(2rem,5vw,3rem)] leading-tight tracking-[-0.03em]">
        페이지를 찾지 못했습니다
      </h1>

      <p className="mt-4 max-w-prose text-muted">
        주소를 다시 확인하거나 홈에서 프로젝트를 찾아보세요.
      </p>

      <div className="mt-9 flex flex-wrap gap-3">
        {/* 옛 목록 주소(/projects)는 이 대화로 넘어간다. 넘김을 한 번 거치지 않게 바로 연다. */}
        <Link
          href={askHref(ASK.projects)}
          className="pixel-panel font-bold bg-accent px-6 py-3 text-accent-ink transition-opacity hover:opacity-85"
        >
          프로젝트 보기
        </Link>
        <Link
          href="/"
          className="pixel-button font-bold px-6 py-3"
        >
          홈으로
        </Link>
      </div>
    </div>
  );
}
