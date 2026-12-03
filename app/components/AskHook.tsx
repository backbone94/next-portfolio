'use client';

import { useEffect, useState } from 'react';
import styles from '../PortfolioHome.module.css';

const questions = [
  [
    '빌드 시간을 어떻게 ', '20초에서 5초', '로 줄였을까요?',
    '어디서 시간이 줄었는지 Jun에게 물어보세요.',
  ],
  [
    '더원서울안과 계정 찾기에 왜 ', '음성 캡차', '를 넣었을까요?',
    '계정 찾기가 어떻게 달라졌는지 들어보세요.',
  ],
  [
    '사내 셔틀의 ', '실시간 위치', '를 어떻게 보여줬을까요?',
    '셔틀 위치가 지도에 뜨기까지의 과정을 살펴보세요.',
  ],
  [
    '약 ', '8,000명', '에게 메일을 보낼 때 왜 시간 초과가 났을까요?',
    '어디서 요청이 막혔고 어떻게 풀었는지 물어보세요.',
  ],
  [
    '이 포트폴리오에는 왜 ', '대화창', '을 만들었을까요?',
    'Jun이 어떤 질문에 답할 수 있는지 알아보세요.',
  ],
] as const;

const QUESTION_INTERVAL = 3000;

export default function AskHook() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setStep(step => step + 1), QUESTION_INTERVAL);
    return () => window.clearInterval(timer);
  }, []);

  const current = step % questions.length;
  const previous = step > 0 ? (step - 1) % questions.length : -1;

  return (
    <p id="ask-hook" className={styles.askCopy}>
      {questions.map(([before, emphasis, after, invitation], index) => {
        const isCurrent = index === current;
        const state = isCurrent ? (step === 0 ? 'current' : 'entering') : index === previous ? 'leaving' : undefined;
        return (
          <span key={emphasis} className={styles.askQuestion} data-state={state} aria-hidden={!isCurrent}>
            {before}<strong>{emphasis}</strong>{after}{' '}{invitation}
          </span>
        );
      })}
    </p>
  );
}
