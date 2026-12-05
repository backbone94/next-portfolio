import { NeonDbError, neon } from '@neondatabase/serverless';
import { unstable_cache } from 'next/cache';
import sanitizeHtml from 'sanitize-html';

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

export const PROJECT_DESCRIPTIONS_TAG = 'project-descriptions';
export const PROJECT_DESCRIPTION_MAX_LENGTH = 30_000;

type SavedDescription = { description: string; revision: number };

export function cleanProjectDescription(html: string) {
  return sanitizeHtml(html.trim(), {
    allowedTags: ['h3', 'p', 'br', 'strong', 'em', 'a', 'ul', 'ol', 'li'],
    allowedAttributes: { a: ['href', { name: 'target', values: ['_blank'] }, 'rel'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attributes) => ({
        tagName,
        attribs: { ...attributes, rel: 'noopener noreferrer' },
      }),
    },
  });
}

const loadPublishedDescriptions = unstable_cache(async () => {
  if (!sql) return [];

  try {
    const rows = await sql`select slug, description from project_description`;
    return rows.map(({ slug, description }) => [String(slug), cleanProjectDescription(String(description))] as const);
  } catch (error) {
    if (!(error instanceof NeonDbError && error.code === '42P01')) {
      console.warn('[projects] 저장한 프로젝트 설명을 읽지 못했습니다.');
    }
    return [];
  }
}, ['published-project-descriptions'], { tags: [PROJECT_DESCRIPTIONS_TAG], revalidate: 300 });

export async function getPublishedProjectDescriptions() {
  return new Map(await loadPublishedDescriptions());
}

type EditDescription =
  | { status: 'ready'; saved: SavedDescription | null }
  | { status: 'unavailable'; message: string };

export async function getProjectDescriptionForEditing(slug: string): Promise<EditDescription> {
  if (!sql) return { status: 'unavailable', message: '데이터베이스에 연결하면 설명을 저장할 수 있습니다.' };

  try {
    const [row] = await sql`select description, revision from project_description where slug = ${slug}`;
    return { status: 'ready', saved: row ? { description: cleanProjectDescription(row.description), revision: row.revision } : null };
  } catch (error) {
    const message = error instanceof NeonDbError && error.code === '42P01'
      ? '프로젝트 설명을 저장할 테이블을 준비해야 합니다.'
      : '저장된 설명을 읽을 수 없습니다. 잠시 후 다시 열어 주세요.';
    return { status: 'unavailable', message };
  }
}

export async function saveProjectDescription(slug: string, description: string, expectedRevision: number) {
  if (!sql) throw new Error('Project description storage is unavailable');

  const rows = expectedRevision === 0
    ? await sql`
        insert into project_description (slug, description) values (${slug}, ${description})
        on conflict (slug) do nothing returning revision`
    : await sql`
        update project_description set description = ${description}, revision = revision + 1
        where slug = ${slug} and revision = ${expectedRevision} returning revision`;

  if (rows.length > 0) return Number(rows[0].revision);

  // 저장 응답을 받지 못해 같은 내용을 다시 보내도 중복 버전을 만들지 않는다.
  const [current] = await sql`select description, revision from project_description where slug = ${slug}`;
  return current?.description === description ? Number(current.revision) : null;
}
