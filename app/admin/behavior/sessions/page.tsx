import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pager, pageRange, parsePage } from '../../pagination';
import { Block, adminHref, number } from '../../ui';
import { isMissingBehaviorTable, loadBehaviorSessions } from '../data';
import SessionTable from '../SessionTable';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '방문 세션 기록 | 관리자', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ page?: string | string[] }> };

export default async function BehaviorSessionsPage({ searchParams }: Props) {
  if (!process.env.ADMIN_PASSWORD) notFound();
  const page = parsePage((await searchParams).page);
  const result = await loadBehaviorSessions(page).catch((error: unknown) => {
    if (isMissingBehaviorTable(error)) return undefined;
    throw error;
  });

  return (
    <div className="mx-auto max-w-shell px-5 pb-24 pt-14 md:px-8">
      <Link href="/admin/behavior" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
        ← 방문 행동
      </Link>
      <h1 className="mt-3 text-[clamp(2rem,5vw,3rem)] font-black leading-[1.05] tracking-[-0.03em]">방문 세션 기록</h1>
      <p className="mt-4 text-muted">최근에 활동한 세션부터 표시합니다. 각 세션을 열면 페이지 이동과 행동 기록을 재생할 수 있습니다.</p>

      {result ? (
        <Block title={`전체 ${number(result.total)}건`} note={pageRange(page, result.total)}>
          <SessionTable sessions={result.sessions} href={(id) => `/admin/behavior?session=${encodeURIComponent(id)}#session`} />
          <Pager page={page} total={result.total} href={(next) => adminHref('/admin/behavior/sessions', { page: next })} />
        </Block>
      ) : (
        <p className="mt-12 text-muted">{result === null ? 'DATABASE_URL이 없어 기록을 읽을 수 없습니다.' : '행동 기록용 데이터베이스 테이블을 준비하면 기록을 볼 수 있습니다.'}</p>
      )}
    </div>
  );
}
