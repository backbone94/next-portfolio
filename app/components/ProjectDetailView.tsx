import Link from 'next/link';
import type { ReactNode } from 'react';
import { detailQuestions, type DetailField, type DetailFields } from '../content/projectDetailCopy';
import type { Project } from '../content/projects';
import ProjectAsk from './ProjectAsk';
import ProjectDescription from './ProjectDescription';
import ProjectFacts from './ProjectFacts';
import ProjectMedia from './ProjectMedia';

export type ProjectEditTarget = DetailField | 'description' | `mediaAlt:${number}`;
export type EditProjectText = (target: ProjectEditTarget, text: string) => ReactNode;

type Props = {
  project: Project;
  text: DetailFields;
  editText?: EditProjectText;
  body?: ReactNode;
};

const factFields = ['type', 'duration', 'role', 'teamSize'] as const;
const backClass = 'pixel-button font-bold mb-6 inline-flex items-center px-3 py-2 text-sm text-muted';

export default function ProjectDetailView({ project, text, editText, body }: Props) {
  return (
    <article className="mx-auto max-w-shell px-5 pb-24 pt-8 md:px-8 md:pt-12">
      {editText ? (
        <div className={backClass}>
          <span aria-hidden="true" className="mr-2">←</span>
          {editText('backLabel', text.backLabel)}
        </div>
      ) : (
        <Link href="/#projects" className={backClass}>
          <span aria-hidden="true" className="mr-2">←</span> {text.backLabel}
        </Link>
      )}
      <header className="pt-3 md:pt-5">
        <h1 className="font-bold text-[clamp(1.8rem,5vw,3rem)] leading-[1.25] tracking-[-0.035em]">
          {editText ? editText('title', text.title) : text.title}
        </h1>
        <ul className="mt-4 flex flex-wrap gap-2 text-[0.8125rem] text-muted">
          {factFields.map((key) => (text[key] || editText) && (
            <li key={key} className="border border-border bg-bg px-2.5 py-1">
              {editText ? editText(key, text[key]) : text[key]}
            </li>
          ))}
        </ul>
        <p className="mt-6 font-semibold leading-[1.75] md:max-lg:text-[0.9rem]">
          {editText ? editText('highlight', text.highlight) : text.highlight}
        </p>
      </header>

      <div className="my-10 md:my-12">
        <ProjectMedia media={project.media} videoLabel={text.videoLabel} editText={editText} priority />
      </div>
      <div className="mb-12 md:mb-14">
        <ProjectFacts text={text} editText={editText} />
      </div>

      {/* 본문과 질문창은 그리드 안에서 각자의 최소 폭에 맞춰 바깥으로 밀어내지 않는다. */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14">
        <div className="min-w-0">
          <section aria-labelledby="how">
            <h2 id="how" className="sr-only">맡은 일과 결과</h2>
            {body ?? <ProjectDescription html={project.description} />}
          </section>
        </div>
        <aside id="project-ask" tabIndex={-1} data-hides-scroll-top className={`scroll-mt-24 lg:sticky lg:self-start ${editText ? 'lg:top-36' : 'lg:top-24'}`}>
          <ProjectAsk
            slug={project.slug}
            title={project.title}
            topics={detailQuestions(text.askQuestions)}
            copy={{
              askTitle: text.askTitle,
              askIntro: text.askIntro,
              askLinkLabel: text.askLinkLabel,
              askPlaceholder: text.askPlaceholder,
              askNotice: text.askNotice,
            }}
            editText={editText}
          />
        </aside>
      </div>
    </article>
  );
}
