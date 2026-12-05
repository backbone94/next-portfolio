import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectDetailView from '../../components/ProjectDetailView';
import { getProject, projects } from '../../content/projects';
import { getPublishedProjectDetail } from '../../lib/project-descriptions';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

/**
 * 프로젝트는 로컬 파일의 고정된 목록이라 여기 없는 슬러그는 존재할 수 없다.
 * 열어 두면 없는 주소마다 서버 렌더를 시도하다 notFound()에 걸리는데, 그때는
 * 404 화면이 스트리밍으로 넘어가 HTML에 아무것도 안 담긴다. 닫아 두면 정적
 * 404 라우트가 그대로 나가 서버가 완성한 화면을 준다.
 */
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const base = getProject((await params).slug);
  if (!base) return {};
  const { project } = await getPublishedProjectDetail(base);

  const thumbnail = project.media.find((item) => item.type === 'image');

  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: 'article',
      title: project.title,
      description: project.summary,
      url: `/projects/${project.slug}`,
      images: thumbnail ? [{ url: thumbnail.src, alt: thumbnail.alt }] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const base = getProject((await params).slug);
  if (!base) notFound();
  const { project, text } = await getPublishedProjectDetail(base);

  return <ProjectDetailView project={project} text={text} />;
}
