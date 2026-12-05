'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import Swiper from 'swiper';
import { A11y, Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import type { MediaItem } from '../content/projects';
import type { EditProjectText } from './ProjectDetailView';
import styles from './ProjectMedia.module.css';

type Props = {
  media: MediaItem[];
  videoLabel?: string;
  editText?: EditProjectText;
  /** 첫 화면에 보이는 캐러셀이면 true. 첫 이미지를 우선 로드한다. */
  priority?: boolean;
};

export default function ProjectMedia({ media, priority = false, videoLabel = '데모 영상 재생', editText }: Props) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  /**
   * 영상은 클릭해야 로드한다. poster가 없어 자동 로드 시 검은 사각형만 보이고,
   * 일부 파일은 75MB라 첫 프레임까지 파일 전체를 받아야 한다.
   */
  const [playing, setPlaying] = useState<number[]>([]);
  /**
   * 서버 렌더 시점에는 알 수 없어 false로 시작한다. 자동 재생 쪽이 기본이고,
   * 축소를 요청한 사용자에게만 마운트 후 멈춘 화면으로 바뀐다.
   */
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Read the browser-only motion preference after hydration.
    setPrefersReducedMotion(query.matches);

    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const carousel = carouselRef.current;
    const controls = controlsRef.current;
    if (!carousel) return;

    // 셀렉터 문자열 대신 엘리먼트를 넘겨 인스턴스를 이 컴포넌트에 가둔다.
    const instance = new Swiper(carousel, {
      modules: [A11y, Navigation, Pagination],
      a11y: {
        prevSlideMessage: '이전 화면',
        nextSlideMessage: '다음 화면',
        paginationBulletMessage: '{{index}}번 화면으로 이동',
      },
      navigation: {
        nextEl: controls?.querySelector<HTMLElement>('.swiper-button-next'),
        prevEl: controls?.querySelector<HTMLElement>('.swiper-button-prev'),
      },
      pagination: {
        el: controls?.querySelector<HTMLElement>('.swiper-pagination'),
        clickable: true,
      },
    });

    return () => instance.destroy(true, true);
  }, []);

  const VideoCard = editText ? 'div' : 'button';
  return (
    /*
      바깥 래퍼가 CSS 변수를 든다. .swiper에 직접 걸면 destroy(cleanStyles)가
      style 속성을 통째로 지워버려서 기본 iOS 블루로 되돌아간다.
    */
    <div
      className="mx-auto max-w-4xl"
      style={
        {
          '--swiper-theme-color': 'rgb(var(--accent))',
          '--swiper-pagination-color': 'rgb(var(--accent))',
          '--swiper-pagination-bullet-inactive-color': 'rgb(var(--text))',
        } as React.CSSProperties
      }
    >
      <div
        ref={carouselRef}
        className="pixel-panel swiper relative aspect-video w-full overflow-hidden bg-surface-2"
      >
        <div className="swiper-wrapper">
          {media.map((item, index) => (
            <div key={item.src} className="swiper-slide flex items-center justify-center">
              {item.type === 'image' ? (
                <Image
                  src={item.src}
                  alt={item.alt}
                  width={800}
                  height={450}
                  sizes="(max-width: 896px) 100vw, 896px"
                  priority={priority && index === 0}
                  loading={priority && index === 0 ? undefined : 'lazy'}
                  className="h-full w-full object-contain"
                />
              ) : item.type === 'animation' ? (
                /*
                  GIF 자리를 대신한다. 소리가 없고 스스로 도는 짧은 화면이라
                  재생 버튼을 두지 않는다. 동작 축소를 요청한 사용자에게는
                  자동 재생 대신 컨트롤을 줘서 직접 켜게 한다.
                */
                <video
                  src={item.src}
                  aria-label={item.alt}
                  autoPlay={!prefersReducedMotion}
                  controls={prefersReducedMotion}
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  className="swiper-no-swiping h-full w-full object-contain"
                />
              ) : playing.includes(index) ? (
                <video
                  src={item.src}
                  aria-label={item.alt}
                  controls
                  autoPlay
                  playsInline
                  className="swiper-no-swiping h-full w-full object-contain"
                />
              ) : (
                <VideoCard
                  type={editText ? undefined : 'button'}
                  aria-label={editText ? undefined : item.alt ? videoLabel + ' (' + item.alt + ')' : videoLabel}
                  onClick={editText ? undefined : () => setPlaying((prev) => [...prev, index])}
                  className="group flex h-full w-full flex-col items-center justify-center gap-3 bg-surface-2"
                >
                  <span className="pixel-panel grid h-14 w-14 place-items-center bg-accent text-accent-ink transition-transform duration-300 group-hover:scale-105">
                    <svg width="18" height="18" viewBox="0 0 15 15" fill="currentColor" aria-hidden>
                      <path d="M4.5 2.8v9.4l8-4.7z" />
                    </svg>
                  </span>
                  <span className="text-sm text-muted">{editText ? editText('videoLabel', videoLabel) : videoLabel}</span>
                </VideoCard>
              )}
              {editText && (
                <div className="swiper-no-swiping absolute bottom-3 right-3 z-10 border border-border bg-bg px-2.5 py-1.5 text-xs">
                  {editText(`mediaAlt:${index}`, (index + 1) + '번째 화면 대체 텍스트 편집')}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {media.length > 1 && (
        <div ref={controlsRef} className={styles.controls} role="group" aria-label="화면 탐색">
          <button type="button" className={`swiper-button-prev ${styles.arrow}`} aria-label="이전 화면" />
          <div className={`swiper-pagination ${styles.pagination}`} />
          <button type="button" className={`swiper-button-next ${styles.arrow}`} aria-label="다음 화면" />
        </div>
      )}
    </div>
  );
}
