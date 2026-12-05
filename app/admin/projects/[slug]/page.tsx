import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resolveProjectDetail } from '../../../content/projectDetailCopy';
import { getProject } from '../../../content/projects';
import { getProjectDescriptionForEditing, getPublishedProjectDetail, PROJECT_DESCRIPTION_MAX_LENGTH } from '../../../lib/project-descriptions';
import ProjectDetailEditor from './ProjectDetailEditor';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: '프로젝트 상세 페이지 편집 | 관리자',
  robots: { index: false, follow: false },
};

export default async function EditProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!process.env.ADMIN_PASSWORD) notFound();
  const base = getProject((await params).slug);
  if (!base) notFound();

  const result = await getProjectDescriptionForEditing(base.slug);
  const { project, text } = result.status === 'ready'
    ? resolveProjectDetail(base, result.saved ?? undefined)
    : await getPublishedProjectDetail(base);
  return (
    <ProjectDetailEditor
      project={project}
      initialFields={text}
      revision={result.status === 'ready' ? result.saved?.revision ?? 0 : 0}
      maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
      unavailable={result.status === 'unavailable' ? result.message : undefined}
    />
  );
}
