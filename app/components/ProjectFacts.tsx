import type { DetailFields } from '../content/projectDetailCopy';
import type { EditProjectText } from './ProjectDetailView';

/**
 * 상세 페이지 본문 위의 요약 카드. 기여도, 주요 기능, 기술 스택, 참고 링크를 한곳에 모은다.
 *
 * 이 페이지를 여는 사람은 대개 본문을 읽기 전에 "무엇을 썼고 얼마나 맡았는지"부터 훑는다.
 * 그래서 본문 뒤가 아니라 앞에 둔다. 항목은 프로젝트 파일에 쉼표로 적힌 글을 나눠 그린다.
 */

const list = (text: string) =>
  text
    .split(/,\s*/)
    .map((item) => item.trim())
    .filter(Boolean);

/** "약 60% (백엔드 개발, …)"에서 표시할 비율, 막대 너비, 맡은 일을 나눈다. */
function parseContribution(text: string) {
  const match = text.match(/^((?:약\s+)?(\d{1,3})%)\s*(?:\((.*)\))?$/);
  if (!match) return null;
  const [, display, percent, parts] = match;
  return { display, percent: Number(percent), parts: parts ? list(parts) : [] };
}

const label = 'font-bold text-[0.8125rem] text-muted';
const filled = 'border border-border bg-surface-2 px-2.5 py-1 text-[0.8125rem] leading-snug text-text/90';

export default function ProjectFacts({ text, editText }: { text: DetailFields; editText?: EditProjectText }) {
  const contribution = text.contribution ? parseContribution(text.contribution) : null;
  const features = list(text.features);
  const stack = list(text.stack);
  const link = text.referenceUrl;

  return (
    // 넓은 화면에서는 두 줄이다. 윗줄은 기여도가 한 줄을 다 쓰고, 아랫줄에 주요 기능·기술 스택·참고가 나란히 선다.
    // 좁은 화면에서는 모두 위아래로 쌓는다.
    <div className="pixel-panel">
      {(text.contribution || editText) && (
        <dl className="p-5 sm:p-6">
          <div>
            <dt className={label}>{editText ? editText('contributionLabel', text.contributionLabel) : text.contributionLabel}</dt>
            <dd className="mt-2">
              {contribution ? (
                // 막대는 한 줄 끝까지 늘여 프로젝트마다 비율 차이가 또렷하게 보이게 한다. 긴 선이 가늘어 보이지 않게 조금 두껍게 둔다.
                <>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-[1.75rem] leading-none">
                      {editText ? editText('contribution', contribution.display) : contribution.display}
                    </span>
                    {/* 숫자를 막대로도 보여 준다. 글자는 옆에 있으니 화면 낭독기에는 감춘다. */}
                    <span aria-hidden className="h-2 flex-1 overflow-hidden bg-surface-2">
                      <span className="block h-full bg-accent" style={{ width: `${contribution.percent}%`, maskImage: 'repeating-linear-gradient(90deg, black 0 8px, transparent 8px 11px)' }} />
                    </span>
                  </div>
                  {contribution.parts.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="맡은 일">
                      {contribution.parts.map((part) => (
                        <li key={part} className={filled}>
                          {editText ? editText('contribution', part) : part}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <span className="leading-[1.75]">
                  {editText ? editText('contribution', text.contribution) : text.contribution}
                </span>
              )}
            </dd>
          </div>
        </dl>
      )}

      {/* 참고는 링크 버튼 하나라 버튼 폭만 쓰고(긴 주소는 16rem에서 줄임표로 자른다), 남은 폭은 주요 기능과 기술 스택이 반씩 나눈다 */}
      <dl
        // grid-cols-1: 좁은 화면에서 열 폭이 가장 긴 태그나 참고 주소를 따라 화면 밖으로 늘어나지 않게 한다
        className={`grid grid-cols-1 divide-y divide-border lg:divide-y-0 ${
          link ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_fit-content(16rem)]' : 'lg:grid-cols-2'
        } ${text.contribution || editText ? 'border-t border-border' : ''}`}
      >
        <div className="p-5 sm:p-6">
          <dt className={label}>{editText ? editText('featuresLabel', text.featuresLabel) : text.featuresLabel}</dt>
          <dd className="mt-3">
            {/* 맡은 일·기술 스택과 같은 옅은 바탕 태그다. 테두리를 두르면 상자가 겹쳐 표처럼 보인다. */}
            <ul className="flex flex-wrap gap-1.5">
              {features.map((feature) => (
                <li key={feature} className={filled}>
                  {editText ? editText('features', feature) : feature}
                </li>
              ))}
            </ul>
            {editText && !features.length && editText('features', '')}
          </dd>
        </div>

        <div className="p-5 sm:p-6">
          <dt className={label}>{editText ? editText('stackLabel', text.stackLabel) : text.stackLabel}</dt>
          <dd className="mt-3">
            <ul className="flex flex-wrap gap-1.5">
              {stack.map((tech) => (
                <li key={tech} className={`${filled} font-medium`}>
                  {editText ? editText('stack', tech) : tech}
                </li>
              ))}
            </ul>
            {editText && !stack.length && editText('stack', '')}
          </dd>
        </div>

        {link && (
          <div className="p-5 sm:p-6">
            <dt className={label}>{editText ? editText('referenceLabel', text.referenceLabel) : text.referenceLabel}</dt>
            <dd className="mt-3 min-w-0">
              {editText ? (
                <div className="pixel-button inline-flex max-w-full items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium">
                  {editText('referenceText', text.referenceText || link.replace(/^https?:\/\//, ''))}
                  <span aria-hidden>↗</span>
                </div>
              ) : (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pixel-button inline-flex max-w-full items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium"
                >
                  <span className="truncate">{text.referenceText || link.replace(/^https?:\/\//, '')}</span>
                  <span aria-hidden>↗</span>
                  <span className="sr-only">(새 창)</span>
                </a>
              )}
            </dd>
          </div>
        )}
      </dl>
      {editText && !link && (
        <div className="border-t border-border px-5 py-3 text-sm text-muted sm:px-6">
          {editText('referenceUrl', '참고 링크 추가')}
        </div>
      )}
    </div>
  );
}
