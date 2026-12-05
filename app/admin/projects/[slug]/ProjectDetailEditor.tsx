'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import ProjectDescription from '../../../components/ProjectDescription';
import ProjectDetailView, { type EditProjectText, type ProjectEditTarget } from '../../../components/ProjectDetailView';
import {
  detailFieldKeys, MEDIA_ALT_MAX_LENGTH, projectDetailFields, type DetailField, type DetailFields,
} from '../../../content/projectDetailCopy';
import type { Project } from '../../../content/projects';
import { submitProjectDescription, type EditorState } from '../actions';

type Props = {
  project: Project;
  initialFields: DetailFields;
  revision: number;
  maxLength: number;
  unavailable?: string;
};

type MediaTarget = `mediaAlt:${number}`;
type TextTarget = Exclude<ProjectEditTarget, 'description'>;

const initialState: EditorState = {};
const longFields = new Set<DetailField>(['summary', 'highlight', 'role', 'contribution', 'features', 'stack', 'askIntro', 'askQuestions', 'askNotice']);
const inputClass = 'mt-2 block w-full border border-border bg-surface px-3 py-2 text-sm leading-relaxed outline-offset-2 focus-visible:outline-accent';
const help: Partial<Record<DetailField, string>> = {
  summary: '브라우저와 검색 결과에 쓰이는 소개입니다.',
  features: '쉼표로 항목을 나누면 각각 표시됩니다.',
  stack: '쉼표로 항목을 나누면 각각 표시됩니다.',
  referenceUrl: '비우면 참고 링크가 표시되지 않습니다.',
  askIntro: '{link} 자리에 전체 대화 링크가 표시됩니다.',
  askQuestions: '한 줄에 질문 하나씩 입력하세요.',
};

const referenceFields: TextTarget[] = ['referenceText', 'referenceUrl', 'referenceLabel'];
const introFields: TextTarget[] = ['askIntro', 'askLinkLabel'];

function isMediaTarget(target: ProjectEditTarget): target is MediaTarget {
  return target.startsWith('mediaAlt:');
}

function targetLabel(target: ProjectEditTarget) {
  if (target === 'description') return '설명 본문';
  if (isMediaTarget(target)) return (Number(target.slice('mediaAlt:'.length)) + 1) + '번째 화면 대체 텍스트';
  return projectDetailFields[target].label;
}

function panelFields(target: TextTarget) {
  const related = referenceFields.includes(target) ? referenceFields : introFields.includes(target) ? introFields : [];
  return [target, ...related.filter((field) => field !== target)];
}

export default function ProjectDetailEditor({ project, initialFields, revision, maxLength, unavailable }: Props) {
  const [state, action, pending] = useActionState(submitProjectDescription.bind(null, project.slug), initialState);
  const [fields, setFields] = useState(initialFields);
  const [mediaAlt, setMediaAlt] = useState(() => project.media.map((item) => item.alt));
  const [description, setDescription] = useState(() => project.description.replace(/\r\n?/g, '\n'));
  const [editing, setEditing] = useState<ProjectEditTarget | null>(null);
  const [previewRequested, setPreviewRequested] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const bodyInput = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const preview = state.preview?.source === description ? state.preview : undefined;
  const showBodyInput = editing === 'description' && !(previewRequested && preview);
  const readOnly = pending || Boolean(unavailable);
  const bodyChanged = description !== (state.preview?.source ?? project.description.replace(/\r\n?/g, '\n'));

  useEffect(() => {
    if (showBodyInput) bodyInput.current?.focus();
    else if (editing && editing !== 'description') panel.current?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
  }, [editing, showBodyInput]);

  function select(target: ProjectEditTarget, event: MouseEvent<HTMLButtonElement>) {
    trigger.current = event.currentTarget;
    setEditing(target);
    if (target === 'description') setPreviewRequested(false);
  }

  function closeEditor() {
    setEditing(null);
    trigger.current?.focus({ preventScroll: true });
  }

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' || (event.key === 'Enter' && event.target instanceof HTMLInputElement)) {
      event.preventDefault();
      closeEditor();
    }
  }

  const editText: EditProjectText = (target, value) => {
    const label = targetLabel(target);
    return (
      <button
        type="button"
        aria-label={label + ' 편집' + (value && value !== label + ' 편집' ? ' ' + value : '')}
        aria-pressed={editing === target}
        className="inline max-w-full cursor-pointer whitespace-normal break-words text-left underline decoration-border decoration-dashed underline-offset-4 hover:text-accent hover:decoration-accent focus-visible:outline-accent aria-pressed:text-accent"
        onClick={(event) => select(target, event)}
        disabled={pending}
      >
        {value || label + ' 추가'}
      </button>
    );
  };

  const media = project.media.map((item, index) => ({ ...item, alt: mediaAlt[index] }));
  const selectedFields = editing && editing !== 'description' ? panelFields(editing) : [];

  return (
    <form action={action} aria-busy={pending}>
      <input type="hidden" name="revision" value={revision} />
      <input type="hidden" name="description" value={description} />
      {detailFieldKeys.map((key) => <input key={key} type="hidden" name={key} value={fields[key]} />)}
      {media.map((item, index) => <input key={item.src} type="hidden" name={'mediaAlt:' + index} value={item.alt} />)}

      <div className="sticky top-[4.125rem] z-40 border-b border-border bg-bg">
        <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3 md:px-8">
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-accent">
            <Link href="/admin/projects" className="underline-offset-4 hover:underline">← 프로젝트 목록</Link>
            <Link href={'/projects/' + project.slug} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
              공개 상세 페이지 열기 ↗
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button type="button" className="text-muted underline underline-offset-4 hover:text-accent" onClick={(event) => select('summary', event)} disabled={pending}>
              검색 결과 소개
            </button>
            <button type="submit" name="intent" value="save" className="pixel-button px-4 py-2 font-bold text-accent disabled:opacity-50" disabled={readOnly}>
              변경사항 저장
            </button>
          </div>
          {state.error && <p role="alert" className="w-full text-sm text-muted">{state.error}</p>}
          {unavailable && <p className="w-full text-sm text-muted">{unavailable}</p>}
        </div>
      </div>

      <p className="mx-auto max-w-shell px-5 pt-4 text-sm text-muted md:px-8">점선이 있는 문구를 눌러 수정하세요.</p>
      <ProjectDetailView
        project={{ ...project, media }}
        text={fields}
        editText={editText}
        body={(
          <div onKeyDown={handleKeys}>
            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
              {editText('description', '본문 편집')}
              {(showBodyInput || bodyChanged) && (
                <button
                  type="submit"
                  name="intent"
                  value="preview"
                  className="pixel-button px-3 py-1.5 font-medium text-accent"
                  onClick={() => setPreviewRequested(true)}
                  disabled={pending}
                >
                  본문 미리보기
                </button>
              )}
              {editing === 'description' && (
                <button type="button" className="text-muted hover:text-accent" onClick={closeEditor}>닫기</button>
              )}
            </div>
            {showBodyInput ? (
              <>
                <label htmlFor="description-input" className="sr-only">설명 본문</label>
                <textarea
                  id="description-input"
                  ref={bodyInput}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={maxLength}
                  readOnly={readOnly}
                  rows={18}
                  spellCheck={false}
                  className={inputClass + ' min-h-80 resize-y font-mono'}
                />
              </>
            ) : (
              <ProjectDescription html={state.preview?.html ?? project.description} />
            )}
          </div>
        )}
      />

      {selectedFields.length > 0 && editing && (
        <section
          ref={panel}
          aria-labelledby="project-text-editor-title"
          className={'fixed inset-x-4 bottom-4 z-[55] max-h-[60dvh] overflow-y-auto border-2 border-border bg-bg p-4 shadow-xl sm:w-96 ' +
            (editing.startsWith('ask') ? 'sm:left-6 sm:right-auto' : 'sm:left-auto sm:right-6')}
          onKeyDown={handleKeys}
        >
          <div className="flex items-center justify-between gap-4">
            <h2 id="project-text-editor-title" className="text-sm font-bold">{targetLabel(editing)} 편집</h2>
            <button type="button" className="pixel-button px-3 py-1.5 text-xs text-muted" onClick={closeEditor}>닫기</button>
          </div>
          {selectedFields.map((field) => {
            const id = 'project-text-' + field;
            const mediaIndex = isMediaTarget(field) ? Number(field.slice('mediaAlt:'.length)) : undefined;
            const key = mediaIndex === undefined ? field as DetailField : undefined;
            const hint = key ? help[key] : undefined;
            const control = {
              id,
              value: key ? fields[key] : mediaAlt[mediaIndex!],
              readOnly,
              maxLength: key ? projectDetailFields[key].maxLength : MEDIA_ALT_MAX_LENGTH,
              'aria-describedby': hint ? id + '-help' : undefined,
              className: inputClass,
              onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                const value = event.target.value;
                if (key) setFields((current) => ({ ...current, [key]: value }));
                else setMediaAlt((current) => current.map((entry, index) => index === mediaIndex ? value : entry));
              },
            };
            return (
              <div key={field} className="mt-4">
                <label htmlFor={id} className="text-sm font-medium">{targetLabel(field)}</label>
                {!key || longFields.has(key)
                  ? <textarea {...control} rows={key === 'askQuestions' ? 5 : 3} />
                  : <input {...control} />}
                {hint && <p id={id + '-help'} className="mt-2 text-xs text-muted">{hint}</p>}
              </div>
            );
          })}
        </section>
      )}
    </form>
  );
}
