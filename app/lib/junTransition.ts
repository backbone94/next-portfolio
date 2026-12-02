import { ASK_PATH } from '../content/site';
import { captureJunFrame, showJunArrival } from './junHandoff';
import { getAskTransition, prefersReducedMotion, trackAskTransition } from './motion';

export type JunPage = 'home' | 'ask';

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => Promise<void>) => {
    ready: Promise<void>;
    finished: Promise<void>;
    skipTransition: () => void;
  };
};

type TraversalEvent = Event & {
  navigationType: string;
  destination: { sameDocument: boolean; index: number; url: string };
  canIntercept: boolean;
  hasUAVisualTransition: boolean;
  intercept(options: { focusReset: 'manual'; precommitHandler: () => Promise<void> }): void;
};

type NavigationWindow = Window & {
  navigation?: EventTarget & { currentEntry: { index: number } | null };
  NavigationPrecommitController?: unknown;
};

export function startJunTransition(toPage: JunPage, navigate: () => void) {
  const viewDocument = document as ViewTransitionDocument;
  if (typeof viewDocument.startViewTransition !== 'function' || prefersReducedMotion() || getAskTransition()) return false;

  const main = document.getElementById('main');
  const fromPage = toPage === 'ask' ? 'home' : 'ask';
  const source = main?.querySelector(`[data-jun-page="${fromPage}"]`);
  if (!main || !source) return false;

  const root = document.documentElement;
  const face = captureJunFrame(source);
  root.setAttribute('data-ask-transition', toPage);
  const transition = viewDocument.startViewTransition(() => {
    const from = source.getBoundingClientRect();
    return new Promise<void>((resolve) => {
      function complete() {
        window.clearTimeout(timeout);
        observer.disconnect();
        resolve();
      }

      const showDestination = () => {
        const destination = main.querySelector(`[data-jun-page="${toPage}"]`);
        const to = destination?.getBoundingClientRect();
        if (!destination || !to?.width || !to.height) return;
        if (!from.width || !from.height || to.bottom <= 0 || to.top >= window.innerHeight) {
          transition.skipTransition();
          complete();
          return;
        }

        root.style.setProperty('--jun-flight-from', `translate(${from.x}px, ${from.y}px) scale(${from.width / to.width}, ${from.height / to.height})`);
        root.style.setProperty('--jun-flight-to', `translate(${to.x}px, ${to.y}px) scale(1)`);
        root.setAttribute('data-jun-flight', '');
        if (face && showJunArrival(destination, face)) {
          root.setAttribute('data-jun-live-flight', '');
          void transition.ready.then(() => {
            face.start(() => {
              const transform = getComputedStyle(root, '::view-transition-group(jun-face)').transform;
              if (!transform?.startsWith('matrix')) return to;
              const matrix = new DOMMatrixReadOnly(transform);
              return {
                left: matrix.e,
                top: matrix.f,
                width: to.width * matrix.a,
                height: to.height * matrix.d,
              };
            });
          }, () => {});
        }
        complete();
      };

      const observer = new MutationObserver(showDestination);
      const timeout = window.setTimeout(() => {
        transition.skipTransition();
        complete();
      }, 1200);
      observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] });
      navigate();
      showDestination();
    });
  });
  trackAskTransition(transition.finished, () => {
    face?.finish();
    root.removeAttribute('data-ask-transition');
    root.removeAttribute('data-jun-flight');
    root.removeAttribute('data-jun-live-flight');
    root.style.removeProperty('--jun-flight-from');
    root.style.removeProperty('--jun-flight-to');
  });
  return true;
}

export function animateJunBack() {
  const { navigation, NavigationPrecommitController } = window as NavigationWindow;
  if (!navigation || typeof NavigationPrecommitController !== 'function') return;

  function onNavigate(event: Event) {
    const traversal = event as TraversalEvent;
    const current = navigation?.currentEntry;
    if (
      location.pathname !== ASK_PATH || traversal.navigationType !== 'traverse' || !traversal.destination.sameDocument ||
      !traversal.canIntercept || !traversal.cancelable || traversal.hasUAVisualTransition || !current ||
      traversal.destination.index < 0 || traversal.destination.index >= current.index
    ) return;

    const destination = new URL(traversal.destination.url);
    if (destination.pathname !== '/' || destination.searchParams.has('q') || prefersReducedMotion()) return;

    traversal.intercept({
      focusReset: 'manual',
      // 홈으로 돌아가기 전에 채팅 화면을 캡처하고, 주소와 스크롤 복원은 브라우저에 맡긴다.
      precommitHandler: () => new Promise<void>((commit) => {
        if (!startJunTransition('home', commit)) commit();
      }),
    });
  }

  navigation.addEventListener('navigate', onNavigate);
  return () => navigation.removeEventListener('navigate', onNavigate);
}
