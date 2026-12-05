import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject } from '../../../content/projects';
import { getProjectDescriptionForEditing, PROJECT_DESCRIPTION_MAX_LENGTH } from '../../../lib/project-descriptions';
import DescriptionEditor from './DescriptionEditor';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: '프로젝트 설명 수정 | 관리자',
  robots: { index: false, follow: false },
};

export default async function EditProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!process.env.ADMIN_PASSWORD) notFound();
  const project = getProject((await params).slug);
  if (!project) notFound();

  const result = await getProjectDescriptionForEditing(project.slug);
  const saved = result.status === 'ready' ? result.saved : null;
  return (
    <div className="mx-auto max-w-shell px-5 pb-24 pt-14 md:px-8">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-accent">
        <Link href="/admin/projects" className="underline-offset-4 hover:underline">← 프로젝트 목록</Link>
        <Link href={`/projects/${project.slug}`} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
          공개 상세 페이지 열기 ↗
        </Link>
      </div>
      <h1 className="mt-3 text-[clamp(1.75rem,5vw,2.75rem)] font-black leading-tight tracking-[-0.03em]">{project.title}</h1>
      <DescriptionEditor
        slug={project.slug}
        initialDescription={saved?.description ?? project.description}
        revision={saved?.revision ?? 0}
        maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
        unavailable={result.status === 'unavailable' ? result.message : undefined}
      />
    </div>
  );
}
