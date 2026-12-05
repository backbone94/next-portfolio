import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject, projects } from '../../content/projects';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: '프로젝트 설명 편집 | 관리자',
  robots: { index: false, follow: false },
};

export default async function AdminProjectsPage({ searchParams }: { searchParams: Promise<{ saved?: string | string[] }> }) {
  if (!process.env.ADMIN_PASSWORD) notFound();
  const { saved } = await searchParams;
  const savedProject = typeof saved === 'string' ? getProject(saved) : undefined;


  return (
    <div className="mx-auto max-w-shell px-5 pb-24 pt-14 md:px-8">
      <Link href="/admin" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
        ← 대시보드
      </Link>
      <h1 className="mt-3 text-[clamp(2rem,5vw,3rem)] font-black leading-[1.05] tracking-[-0.03em]">프로젝트 설명 편집</h1>
      {savedProject && (
        <p role="status" className="mt-4 text-sm text-muted">‘{savedProject.title}’ 설명을 저장했습니다.</p>
      )}
      <ul className="mt-8 grid max-w-3xl gap-3">
        {projects.map((project) => (
          <li key={project.slug}>
            <Link
              href={`/admin/projects/${project.slug}`}
              className="pixel-button flex w-full items-center justify-between gap-4 px-4 py-3 text-sm font-medium hover:text-accent"
            >
              {project.title}<span aria-hidden="true" className="text-accent">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
