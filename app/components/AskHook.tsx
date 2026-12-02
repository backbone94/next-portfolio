const questions = [
  ['빌드 시간을 어떻게 ', '20초에서 5초', '로 줄였을까요?'],
  ['더원서울안과 계정 찾기에 왜 ', '음성 캡차', '를 넣었을까요?'],
  ['사내 셔틀의 ', '실시간 위치', '를 어떻게 보여줬을까요?'],
  ['약 ', '8,000명', '에게 메일을 보낼 때 왜 시간 초과가 났을까요?'],
  ['이 포트폴리오에는 왜 ', '대화창', '을 만들었을까요?'],
] as const;

// 브라우저가 본문을 그리기 전에 표시할 질문을 정한다. 같은 문서 안에서는 질문을 유지한다.
export const ASK_HOOK_SCRIPT = `
  (() => {
    const count = ${questions.length};
    const key = 'leejj:home-ask-question';
    const isHome = location.pathname === '/';
    let index = 0;

    try {
      const previous = Number(sessionStorage.getItem(key) ?? '-1');
      const hasPrevious = Number.isInteger(previous) && previous >= 0 && previous < count;
      if (hasPrevious) index = isHome ? (previous + 1) % count : previous;
      if (isHome || !hasPrevious) sessionStorage.setItem(key, String(index));
    } catch {
      if (isHome) index = Math.floor(Math.random() * count);
    }

    if (index === 0) return;
    const style = document.documentElement.style;
    style.setProperty('--home-ask-question-0', 'none');
    style.setProperty('--home-ask-question-' + index, 'inline');
  })();
`;

export default function AskHook() {
  return (
    <p id="ask-hook">
      {questions.map(([before, emphasis, after], index) => (
        <span key={emphasis} style={{ display: `var(--home-ask-question-${index}, ${index === 0 ? 'inline' : 'none'})` }}>
          {before}<strong>{emphasis}</strong>{after}
        </span>
      ))}
      {' '}Jun에게 프로젝트 뒷이야기를 물어보세요.
    </p>
  );
}
