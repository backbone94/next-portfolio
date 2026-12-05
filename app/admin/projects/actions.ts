'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { headers } from 'next/headers';
import { notFound, redirect, RedirectType } from 'next/navigation';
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
    return { ...previous, error: '설명 저장 또는 미리보기를 선택해 주세요.' };
  }

  const version = form.get('revision');
  if (typeof version !== 'string' || !/^\d{1,10}$/.test(version) || Number(version) >= 2_147_483_647) {
    return { ...previous, error: '현재 설명을 다시 열고 저장해 주세요.' };
  }

  let revision: number | null;
  try {
    revision = await saveProjectDescription(project.slug, description, Number(version));
  } catch {
    return { ...previous, error: '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  }
  if (revision === null) {
    return { ...previous, error: '다른 탭에서 설명을 먼저 저장했습니다. 작성한 내용을 복사한 뒤 페이지를 다시 열어 주세요.' };
  }

  updateTag(PROJECT_DESCRIPTIONS_TAG);
  revalidatePath(`/projects/${project.slug}`);
  redirect(`/admin/projects?saved=${encodeURIComponent(project.slug)}`, RedirectType.replace);
}
