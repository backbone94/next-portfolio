import { PROJECT_QUESTIONS } from './projectQuestions';
import type { Project } from './projects';
import { RECORD_NOTICE } from './site';

export const projectDetailFields = {
  title: { label: '제목', maxLength: 160 },
  summary: { label: '한 줄 소개', maxLength: 360 },
  highlight: { label: '상단 요약', maxLength: 800 },
  type: { label: '프로젝트 유형', maxLength: 80 },
  duration: { label: '진행 기간', maxLength: 120 },
  role: { label: '맡은 역할', maxLength: 500 },
  teamSize: { label: '팀 규모', maxLength: 120 },
  contribution: { label: '기여도', maxLength: 600 },
  features: { label: '주요 기능', maxLength: 1200 },
  stack: { label: '기술 스택', maxLength: 1000 },
  referenceUrl: { label: '참고 링크 주소', maxLength: 1200 },
  referenceText: { label: '참고 링크에 표시할 글', maxLength: 300 },
  backLabel: { label: '목록으로 가는 버튼', maxLength: 80 },
  contributionLabel: { label: '기여도 항목 제목', maxLength: 80 },
  featuresLabel: { label: '주요 기능 항목 제목', maxLength: 80 },
  stackLabel: { label: '기술 스택 항목 제목', maxLength: 80 },
  referenceLabel: { label: '참고 링크 항목 제목', maxLength: 80 },
  videoLabel: { label: '영상 재생 버튼', maxLength: 100 },
  askTitle: { label: '질문창 제목', maxLength: 120 },
  askIntro: { label: '질문창 안내', maxLength: 600 },
  askLinkLabel: { label: '전체 대화 링크에 표시할 글', maxLength: 100 },
  askPlaceholder: { label: '질문 입력칸 안내', maxLength: 180 },
  askNotice: { label: '질문창 아래 안내', maxLength: 360 },
  askQuestions: { label: '추천 질문', maxLength: 2400 },
} as const;

export type DetailField = keyof typeof projectDetailFields;
export type DetailFields = Record<DetailField, string>;
export type ProjectDetailCopy = Partial<DetailFields> & { mediaAlt?: Record<string, string> };

export const MEDIA_ALT_MAX_LENGTH = 1000;
export const QUESTION_MAX_LENGTH = 200;
export const detailFieldKeys = Object.keys(projectDetailFields) as DetailField[];

export function projectDetailDefaults(project: Project): DetailFields {
  const referenceUrl = project.github || project.reference || '';
  const questions = (PROJECT_QUESTIONS[project.slug] ?? []).map(({ question }) => question);
  if (!questions.length) questions.push('가장 어려웠던 점은?');
  questions.push('맡은 역할은?', '결과는 어땠어요?');

  return {
    title: project.title,
    summary: project.summary,
    highlight: project.highlight,
    type: project.tags[0] ?? '',
    duration: project.duration,
    role: project.role,
    teamSize: project.teamSize,
    contribution: project.contribution,
    features: project.features,
    stack: project.stack,
    referenceUrl,
    referenceText: referenceUrl.replace(/^https?:\/\//, ''),
    backLabel: '프로젝트 목록',
    contributionLabel: '기여도',
    featuresLabel: '주요 기능',
    stackLabel: '기술 스택',
    referenceLabel: project.github ? 'GitHub' : '참고',
    videoLabel: '데모 영상 재생',
    askTitle: 'Jun에게 프로젝트 질문하기',
    askIntro: '아래에서 질문을 고르거나 직접 입력할 수 있어요. 경력과 다른 프로젝트는 {link}에서 물어보세요.',
    askLinkLabel: '전체 대화',
    askPlaceholder: '이 프로젝트에서 궁금한 점을 적어 주세요',
    askNotice: RECORD_NOTICE,
    askQuestions: questions.join('\n'),
  };
}

export function referenceUrlIsAllowed(value: string) {
  if (!value) return true;
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function detailQuestions(text: string) {
  return Array.from(new Set(text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)));
}

export function resolveProjectDetail(base: Project, saved?: { description: string; copy: ProjectDetailCopy }) {
  const text = projectDetailDefaults(base);
  for (const key of detailFieldKeys) {
    const value = saved?.copy[key];
    if (typeof value === 'string') text[key] = value;
  }
  if (!referenceUrlIsAllowed(text.referenceUrl)) text.referenceUrl = '';
  if (saved?.copy.referenceUrl !== undefined && saved.copy.referenceText === undefined) {
    text.referenceText = text.referenceUrl.replace(/^https?:\/\//, '');
  }

  const project: Project = {
    ...base,
    title: text.title,
    summary: text.summary,
    highlight: text.highlight,
    tags: [text.type, ...base.tags.slice(1)],
    duration: text.duration,
    role: text.role,
    teamSize: text.teamSize,
    contribution: text.contribution,
    features: text.features,
    stack: text.stack,
    description: saved?.description ?? base.description,
    media: base.media.map((item) => {
      const alt = saved?.copy.mediaAlt?.[item.src];
      return typeof alt === 'string' ? { ...item, alt } : item;
    }),
  };

  return { project, text };
}
