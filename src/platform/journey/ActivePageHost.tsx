import { Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type AnimationEvent, type ComponentType, type LazyExoticComponent } from 'react';
import './ActivePageHost.css';
import { JourneyExitConfirmation } from './JourneyExitConfirmation';
import { HomePresentationRoot } from '../home/HomePresentationRoot';
import { AppErrorBoundary } from '../../shared/components/AppErrorBoundary';
import { getActiveJourneyDestination, getActiveJourneyKey, type JourneyTransition } from './journeyController';
import { JourneyPageIdentityProvider, useJourneyController, useJourneySnapshot } from './JourneyControllerProvider';
import { resolveJourneyPage, type JourneyPageProps } from './journeyPageRegistry';
import type { ExperienceDestination } from './journey.types';
import { MOTION_CONFIG, useMotionState } from '../../shared/motion';

type PageDescriptor = {
  destination: ExperienceDestination;
  key: string;
  instanceId: string;
};

function PageLoadingSurface({ overlay = false }: { overlay?: boolean }) {
  return <div className={overlay ? 'journey-page-loading journey-page-loading--overlay' : 'journey-page-loading'} role="status" aria-live="polite" aria-busy="true">
    <div className="journey-page-loading__panel">
      <span className="journey-page-loading__indicator" aria-hidden="true" />
      <strong>Đang mở không gian làm việc</strong>
      <span>Đang tải trang…</span>
    </div>
  </div>;
}

function UnavailablePage({ onReturnHome }: { onReturnHome: () => void }) {
  return <main role="alert" style={{ minHeight: '50vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
    <section>
      <h1>Trang chưa khả dụng</h1>
      <p>Chức năng này chưa có Page triển khai hoặc hiện chưa sẵn sàng.</p>
      <button type="button" onClick={onReturnHome}>Về trang chủ</button>
    </section>
  </main>;
}

type ResolvedPageProps = {
  Page: LazyExoticComponent<ComponentType<JourneyPageProps>>;
  pageProps: JourneyPageProps;
  onReady?: () => void;
};
function ResolvedPage({ Page, pageProps, onReady }: ResolvedPageProps) {
  useLayoutEffect(() => {
    onReady?.();
  }, [onReady]);
  return <Page {...pageProps} />;
}

type PageSurfaceProps = {
  descriptor: PageDescriptor;
  pageProps: JourneyPageProps;
  role: 'active' | 'outgoing' | 'incoming';
  transition: JourneyTransition | null;
  onReady?: () => void;
  onActive?: (instanceId: string) => void;
  onAnimationEnd?: (event: AnimationEvent<HTMLDivElement>, instanceId: string) => void;
  onError?: (error: Error) => void;
};
function PageSurface({
  descriptor,
  pageProps,
  role,
  transition,
  onReady,
  onActive,
  onAnimationEnd,
  onError,
}: PageSurfaceProps) {
  const Page = resolveJourneyPage(descriptor.destination);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const identity = useMemo(() => ({
    destinationKey: descriptor.key,
    instanceId: descriptor.instanceId,
  }), [descriptor.key, descriptor.instanceId]);

  useLayoutEffect(() => {
    if (surfaceRef.current) surfaceRef.current.inert = role === 'outgoing' || (role === 'incoming' && transition?.phase === 'transitioning');
    if (role === 'active') onActive?.(descriptor.instanceId);
  }, [descriptor.instanceId, onActive, role, transition?.phase]);

  if (!Page) {
    return <div className="journey-page-surface"><UnavailablePage onReturnHome={() => undefined} /></div>;
  }

  const phase = transition?.phase;
  const motionClass = transition && phase === 'transitioning'
    ? role === 'incoming'
      ? ` journey-page-surface--enter-${transition.direction}`
      : role === 'outgoing'
        ? ` journey-page-surface--exit-${transition.direction}`
        : ''
    : '';
  // A Pop reveals the previous Page beneath the Page being dismissed.
  // Push and neutral Replace keep the incoming Page above the source.
  const backLayerClass = transition?.direction === 'back'
    ? role === 'outgoing'
      ? ' journey-page-surface--back-source-layer'
      : role === 'incoming'
        ? ' journey-page-surface--back-target-layer'
        : ''
    : '';
  const className = [
    'journey-page-surface',
    `journey-page-surface--${role}`,
    motionClass,
    backLayerClass,
  ].filter(Boolean).join(' ');

  const content = (
    <JourneyPageIdentityProvider identity={identity}>
      <AppErrorBoundary onError={onError}>
        <Suspense fallback={<PageLoadingSurface overlay={role !== 'active'} />}>
          <ResolvedPage Page={Page} pageProps={pageProps} onReady={onReady} />
        </Suspense>
      </AppErrorBoundary>
    </JourneyPageIdentityProvider>
  );

  return (
    <div
      ref={surfaceRef}
      className={className}
      data-page-key={descriptor.key}
      data-page-kind={descriptor.destination.kind}
      data-page-instance={descriptor.instanceId}
      data-journey-role={role}
      data-transition-direction={transition?.direction ?? 'none'}
      aria-hidden={role === 'outgoing' ? true : undefined}
      onAnimationEnd={(event) => onAnimationEnd?.(event, descriptor.instanceId)}
    >
      {descriptor.destination.kind === 'home'
        ? <HomePresentationRoot platform={pageProps.platform}>{content}</HomePresentationRoot>
        : content}
    </div>
  );
}

export function ActivePageHost(props: JourneyPageProps) {
  const snapshot = useJourneySnapshot();
  const controller = useJourneyController();
  const { prefersReducedMotion } = useMotionState();
  const hostId = useId();
  const destination = getActiveJourneyDestination(snapshot);
  const pageKey = getActiveJourneyKey(snapshot);
  const initialPageInstanceId = `journey-page-root-${hostId}`;
  const activePage: PageDescriptor = {
    destination,
    key: pageKey,
    instanceId: snapshot.activePageInstanceId ?? initialPageInstanceId,
  };
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const completedSurfacesRef = useRef(new Set<string>());
  const transition = snapshot.transition;

  const handleActivePageMounted = useCallback((instanceId: string) => {
    controller.setActivePageInstance(instanceId);
  }, [controller]);

  const homeReturnContext = snapshot.stack.find((entry) => entry.destination.kind === 'home')?.homeReturnContext;

  const incomingPage: PageDescriptor | null = transition ? {
    destination: transition.target,
    key: transition.targetKey,
    instanceId: transition.targetPageInstanceId,
  } : null;

  const finishTransition = useCallback((transactionId: string) => {
    const current = controller.getSnapshot().transition;
    if (!current || current.id !== transactionId || current.phase !== 'transitioning') return;
    setTransitionError(null);
    completedSurfacesRef.current.clear();
    controller.completeTransition(transactionId);
  }, [controller]);

  const handleIncomingReady = useCallback((transactionId: string) => {
    const pending = controller.getSnapshot().transition;
    if (pending?.id === transactionId && pending.phase === 'preparing' && pending.target.kind === 'feature') {
      // Normalize the viewport before the first motion frame. Doing this after
      // commit moves the entire Page after its animation and creates a visible snap.
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    controller.markTransitionReady(transactionId);
  }, [controller]);

  const handleIncomingError = useCallback((transactionId: string, error: Error) => {
    completedSurfacesRef.current.clear();
    if (controller.abortTransition(transactionId)) {
      setTransitionError('Không thể tải Page đích. Trang hiện tại vẫn được giữ nguyên.');
    }
  }, [controller]);

  const handleAnimationEnd = useCallback((event: AnimationEvent<HTMLDivElement>, instanceId: string) => {
    if (event.target !== event.currentTarget || !event.animationName.startsWith('journey-page-')) return;
    const current = controller.getSnapshot().transition;
    if (!current || current.phase !== 'transitioning') return;
    completedSurfacesRef.current.add(instanceId);
    if (completedSurfacesRef.current.has(current.sourcePageInstanceId ?? '')
      && completedSurfacesRef.current.has(current.targetPageInstanceId)) {
      finishTransition(current.id);
    }
  }, [controller, finishTransition]);

  useEffect(() => {
    if (!transition || transition.phase !== 'preparing') return;
    const timer = window.setTimeout(() => {
      if (controller.abortTransition(transition.id)) {
        setTransitionError('Page đích tải quá lâu. Trang hiện tại vẫn được giữ nguyên.');
      }
    }, MOTION_CONFIG.journey.pagePrepareTimeoutMs);
    return () => window.clearTimeout(timer);
  }, [transition?.id, transition?.phase, controller]);

  useEffect(() => {
    if (!transition || transition.phase !== 'transitioning') return;
    const timer = window.setTimeout(
      () => finishTransition(transition.id),
      prefersReducedMotion
        ? MOTION_CONFIG.journey.pageTransitionReducedFallbackMs
        : MOTION_CONFIG.journey.pageTransitionFallbackMs,
    );
    return () => window.clearTimeout(timer);
  }, [transition?.id, transition?.phase, prefersReducedMotion, finishTransition]);

  useEffect(() => () => {
    const pending = controller.getSnapshot().transition;
    if (pending) controller.abortTransition(pending.id);
  }, [controller]);

  const activePageProps = {
    ...props,
    onLogout: () => { void controller.requestExternalExit(props.onLogout); },
    isPageActive: !transition,
    homeReturnContext: activePage.destination.kind === 'home' ? homeReturnContext : undefined,
  };
  const incomingPageProps = incomingPage
    ? {
        ...props,
        isPageActive: false,
        homeReturnContext: incomingPage.destination.kind === 'home' ? homeReturnContext : undefined,
      }
    : null;

  if (!resolveJourneyPage(activePage.destination)) {
    return <UnavailablePage onReturnHome={() => {
      void controller.dispatch({ kind: 'replace', destination: { kind: 'home' } });
    }} />;
  }

  return (
    <>
    <div className="journey-page-host" data-journey-phase={transition?.phase ?? 'idle'}>
      <PageSurface
        key={activePage.instanceId}
        descriptor={activePage}
        pageProps={activePageProps}
        role={transition ? 'outgoing' : 'active'}
        transition={transition}
        onActive={handleActivePageMounted}
        onAnimationEnd={handleAnimationEnd}
      />
      {incomingPage && incomingPageProps && transition && (
        <PageSurface
          key={incomingPage.instanceId}
          descriptor={incomingPage}
          pageProps={incomingPageProps}
          role="incoming"
          transition={transition}
          onReady={() => handleIncomingReady(transition.id)}
          onAnimationEnd={handleAnimationEnd}
          onError={(error) => handleIncomingError(transition.id, error)}
        />
      )}
      {transitionError && (
        <div className="journey-page-transition-error" role="alert">
          <span>Không thể chuyển trang. Nội dung trang hiện tại vẫn được giữ nguyên.</span>
          <button type="button" onClick={() => setTransitionError(null)} aria-label="Đóng thông báo">Đóng</button>
        </div>
      )}
    </div>
    <JourneyExitConfirmation />
    </>
  );
}
