'use client';

import { useActionState, useState } from 'react';
import ProjectDescription from '../../../components/ProjectDescription';
import { submitProjectDescription, type EditorState } from '../actions';

type Props = {
  slug: string;
  initialDescription: string;
  revision: number;
  maxLength: number;
  unavailable?: string;
};

const initialState: EditorState = {};

export default function DescriptionEditor({ slug, initialDescription, revision, maxLength, unavailable }: Props) {
  const [state, action, pending] = useActionState(submitProjectDescription.bind(null, slug), initialState);
  const [description, setDescription] = useState(() => initialDescription.replace(/\r\n?/g, '\n'));
  const [previewOpen, setPreviewOpen] = useState(false);
  const preview = previewOpen && state.preview?.source === description ? state.preview : undefined;

  return (
    <div className="mt-8 max-w-4xl">
      <form action={action} aria-busy={pending}>
        <input name="revision" type="hidden" value={revision} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="description" className="text-sm font-semibold">설명 본문</label>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={!preview}
              className="pixel-button px-3 py-2 text-sm font-bold text-muted aria-pressed:text-accent disabled:opacity-50"
              onClick={() => setPreviewOpen(false)}
              disabled={pending}
            >
              편집
            </button>
            <button
              type="submit"
              name="intent"
              value="preview"
              aria-pressed={Boolean(preview)}
              className="pixel-button px-3 py-2 text-sm font-bold text-muted aria-pressed:text-accent disabled:opacity-50"
              onClick={() => setPreviewOpen(true)}
              disabled={pending}
            >
              미리보기
            </button>
          </div>
        </div>
        <p id="description-help" className="mt-2 text-sm text-muted">
          제목, 문단, 강조, 링크는 기존 HTML 형식으로 편집할 수 있습니다.
        </p>
        <div className="relative mt-3">
          <textarea
            id="description"
            name="description"
            aria-describedby="description-help"
            className={`block min-h-80 w-full resize-y border border-border bg-surface px-4 py-3 font-mono text-sm leading-relaxed outline-offset-2 focus-visible:outline-accent ${preview ? 'invisible' : ''}`}
            rows={18}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            readOnly={Boolean(preview) || pending || Boolean(unavailable)}
            maxLength={maxLength}
            required
            spellCheck={false}
          />
          {preview && (
            <section aria-labelledby="description-preview" tabIndex={0} className="absolute inset-0 overflow-auto break-words border border-border bg-surface p-5 outline-offset-2 focus-visible:outline-accent md:p-6">
              <h2 id="description-preview" className="sr-only">저장 전 미리보기</h2>
              <ProjectDescription html={preview.html} />
            </section>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="submit" name="intent" value="save" className="pixel-button px-4 py-2 text-sm font-bold text-accent disabled:opacity-50" disabled={pending || Boolean(unavailable)}>
            설명 저장
          </button>
        </div>
        {state.error && <p role="alert" className="mt-4 text-sm text-muted">{state.error}</p>}
        {unavailable && <p className="mt-4 text-sm text-muted">{unavailable}</p>}
      </form>
    </div>
  );
}
