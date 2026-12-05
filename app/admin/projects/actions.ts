'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { headers } from 'next/headers';
import { notFound, redirect, RedirectType } from 'next/navigation';
import {
  detailFieldKeys, detailQuestions, MEDIA_ALT_MAX_LENGTH, projectDetailDefaults, projectDetailFields,
  QUESTION_MAX_LENGTH, referenceUrlIsAllowed, type ProjectDetailCopy,
} from '../../content/projectDetailCopy';
import { getProject } from '../../content/projects';
import { isAdminAuthorized } from '../../lib/admin-auth';
import {
  cleanProjectDescription, PROJECT_DESCRIPTION_MAX_LENGTH, PROJECT_DESCRIPTIONS_TAG, saveProjectDescription,
} from '../../lib/project-descriptions';

export type EditorState = {
  error?: string;
  preview?: { source: string; html: string };
};

export async function submitProjectDescription(slug: string, previous: EditorState, form: FormData): Promise<EditorState> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !isAdminAuthorized({ headers: await headers() }, password)) notFound();

  const project = getProject(slug);
  if (!project) notFound();

  const source = form.get('description');
  if (typeof source !== 'string' || source.length > PROJECT_DESCRIPTION_MAX_LENGTH) {
    return { ...previous, error: '설명을 30,000자 이내로 입력해 주세요.' };
  }

  const description = cleanProjectDescription(source);
  if (!description.replace(/<[^>]*>/g, '').trim()) {
    return { ...previous, error: '설명에 본문을 입력해 주세요.' };
  }
  const intent = form.get('intent');
  if (intent === 'preview') {
    return { preview: { source: source.replace(/\r\n?/g, '\n'), html: description } };
  }
  if (intent !== 'save') {
    return { ...previous, error: '저장 또는 미리보기를 선택해 주세요.' };
  }

  const version = form.get('revision');
  if (typeof version !== 'string' || !/^\d{1,10}$/.test(version) || Number(version) >= 2_147_483_647) {
    return { ...previous, error: '편집 화면을 다시 열고 저장해 주세요.' };
  }

  const defaults = projectDetailDefaults(project);
  const copy: ProjectDetailCopy = {};
  for (const key of detailFieldKeys) {
    const field = projectDetailFields[key];
    const entry = form.get(key);
    if (typeof entry !== 'string' || entry.length > field.maxLength) {
      return { ...previous, error: field.label + ' 입력을 확인해 주세요.' };
    }
    const value = entry.replace(/\r\n?/g, '\n').trim();
    if (value !== defaults[key]) copy[key] = value;
  }
  if (!(copy.title ?? defaults.title).trim()) {
    return { ...previous, error: '프로젝트 제목을 입력해 주세요.' };
  }
  if (!referenceUrlIsAllowed(copy.referenceUrl ?? defaults.referenceUrl)) {
    return { ...previous, error: '참고 링크에 http 또는 https 주소를 입력해 주세요.' };
  }
  if (detailQuestions(copy.askQuestions ?? defaults.askQuestions).some((question) => question.length > QUESTION_MAX_LENGTH)) {
    return { ...previous, error: '추천 질문은 한 줄에 하나씩, 질문마다 200자 이내로 입력해 주세요.' };
  }

  const mediaAlt: Record<string, string> = {};
  for (const [index, media] of project.media.entries()) {
    const value = form.get('mediaAlt:' + index);
    if (typeof value !== 'string' || value.length > MEDIA_ALT_MAX_LENGTH) {
      return { ...previous, error: '이미지와 영상의 대체 텍스트를 확인해 주세요.' };
    }
    if (value.trim() !== media.alt) mediaAlt[media.src] = value.trim();
  }
  if (Object.keys(mediaAlt).length) copy.mediaAlt = mediaAlt;


  let revision: number | null;
  try {
    revision = await saveProjectDescription(project.slug, description, copy, Number(version));
  } catch {
    return { ...previous, error: '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  }
  if (revision === null) {
    return { ...previous, error: '다른 탭에서 프로젝트 문구를 먼저 저장했습니다. 작성한 내용을 복사한 뒤 페이지를 다시 열어 주세요.' };
  }

  updateTag(PROJECT_DESCRIPTIONS_TAG);
  revalidatePath(`/projects/${project.slug}`);
  redirect(`/admin/projects?saved=${encodeURIComponent(project.slug)}`, RedirectType.replace);
}
