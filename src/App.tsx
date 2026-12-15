import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

declare const __RETAILOS_BUILD_ID__: string;
import LoginExperience from './features/auth/screens/LoginExperience';
import './styles/auth-journey.css';
import { clearLastLoginName, saveLastLoginName } from './features/auth/services/lastLoginStore';
import { clearSession, readSession, saveSession } from './features/auth/services/sessionStore';
import { signOutCurrentDevice, toEmployeeSession } from './features/auth/services/employeeAuthGateway';
import { validateEmployeeSession } from './features/auth/services/sessionProfileValidation';
import { supabaseClient } from './features/auth/services/supabaseClient';
import { clearCachedModuleData, startSharedDatasetEventBridge } from './features/data/moduleDataService';
import { startHamperCatalogSync } from './features/seasonal/hamper/hamperCatalogSync';
import { startHamperCollectionSync } from './features/seasonal/hamper/hamperCollectionSync';
import { startSeasonalCatalogSync } from './features/seasonal/data/seasonalCatalogSync';
import { startSnapshotReleaseRuntime } from './features/data/snapshotReleaseRuntime';
import type { EmployeeSession } from './shared/domain/employee';
import { getDepartment } from './shared/config/departments';
import { ExperienceBackground } from './shared/components/ExperienceBackground';
import AuthenticatedAppShell from './platform/shell/AuthenticatedAppShell';
import { useAdaptiveAppearance } from './shared/hooks/useAdaptiveAppearance';

import { MOTION_CONFIG, useMotionState } from './shared/motion';
import type { MotionOrigin } from './shared/motion';
import { releaseCameraStream } from './shared/services/cameraSession';
import { notifyPwaUpdateSafetyChanged, registerPwaUpdateBlocker } from './shared/pwa/updateSafety';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

type AuthJourney = 'login' | 'identity' | 'home';

export default function App() {
  useAdaptiveAppearance();
  const { prefersReducedMotion } = useMotionState();
  const [employee, setEmployee] = useState<EmployeeSession | null>(null);
  const [authJourney, setAuthJourney] = useState<AuthJourney>('login');
  const [authReady, setAuthReady] = useState(false);
  const [authStartupNotice, setAuthStartupNotice] = useState('');
  const [identityOrigin, setIdentityOrigin] = useState<MotionOrigin | null>(null);
  const [isEnteringHome, setIsEnteringHome] = useState(false);
  const [isLeavingHome, setIsLeavingHome] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const transitionStateRef = useRef({ isEnteringHome, isLeavingHome });
  const employeeRef = useRef<EmployeeSession | null>(employee);
  const validationInFlightRef = useRef<Promise<void> | null>(null);
  const retryValidationRef = useRef<() => void>(() => undefined);
  transitionStateRef.current = { isEnteringHome, isLeavingHome };
  employeeRef.current = employee;

  useEffect(() => {
    let cancelled = false;
    const validationController = new AbortController();

    const validateSession = (): Promise<void> => {
      if (validationInFlightRef.current) return validationInFlightRef.current;

      const task = (async () => {
        if (!supabaseClient) {
          const cachedEmployee = !navigator.onLine ? readSession() : null;
          if (!cachedEmployee) clearSession();
          if (!cancelled) {
            setEmployee(cachedEmployee);
            setAuthJourney(cachedEmployee ? 'home' : 'login');
            setAuthStartupNotice('');
            setAuthReady(true);
          }
          return;
        }

        try {
          const { data, error } = await supabaseClient.auth.getSession();
          if (cancelled) return;
          const authSession = data.session;
          if (error) {
            // A storage/SDK failure is not proof that the server-side identity is invalid.
            if (!cancelled) {
              if (!navigator.onLine) {
                const cachedEmployee = readSession();
                setEmployee(cachedEmployee);
                setAuthJourney(cachedEmployee ? 'home' : 'login');
              }
              if (!employeeRef.current && navigator.onLine) {
                setAuthStartupNotice('Không thể kiểm tra phiên làm việc lúc này.');
              }
              setAuthReady(true);
            }
            return;
          }

          if (!authSession) {
            const cachedEmployee = !navigator.onLine ? readSession() : null;
            if (!cachedEmployee) clearSession();
            if (!cancelled) {
              setEmployee(cachedEmployee);
              setAuthJourney(cachedEmployee ? 'home' : 'login');
              setAuthStartupNotice('');
              setAuthReady(true);
            }
            return;
          }

          if (!navigator.onLine) {
            const cachedEmployee = readSession();
            if (!cancelled) {
              setEmployee(cachedEmployee);
              setAuthJourney(cachedEmployee ? 'home' : 'login');
              setAuthStartupNotice('');
              setAuthReady(true);
            }
            return;
          }

          const validation = await validateEmployeeSession(authSession.access_token, validationController.signal);
          if (cancelled) return;
          if (validation.kind === 'unauthorized') {
            await signOutCurrentDevice();
            clearSession();
            if (!cancelled) {
              setEmployee(null);
              setAuthJourney('login');
              setAuthStartupNotice('');
              setAuthReady(true);
            }
            return;
          }

          if (validation.kind === 'unavailable') {
            // 429/5xx/network failures do not invalidate a locally persisted Supabase session.
            // Keep an already authenticated in-memory identity; never promote an offline
            // identity snapshot to an authenticated session during an online outage.
            if (!cancelled) {
              if (!employeeRef.current) {
                setEmployee(null);
                setAuthJourney('login');
                setAuthStartupNotice('Không thể kiểm tra phiên làm việc lúc này.');
              }
              setAuthReady(true);
            }
            return;
          }

          const restoredEmployee = !validation.profile.must_change_password
            ? toEmployeeSession(validation.profile)
            : null;

          if (!restoredEmployee) {
            await signOutCurrentDevice();
            clearSession();
            if (!cancelled) {
              setEmployee(null);
              setAuthJourney('login');
              setAuthStartupNotice('');
              setAuthReady(true);
            }
            return;
          }

          saveSession(restoredEmployee);
          if (!cancelled) {
            setEmployee(restoredEmployee);
            setAuthJourney('home');
            setAuthStartupNotice('');
            setAuthReady(true);
          }
        } catch {
          // Keep the SDK session intact on transient errors. Offline identity is
          // only a presentation fallback and never becomes an authorization source.
          if (!cancelled) {
            if (!navigator.onLine) {
              const cachedEmployee = readSession();
              setEmployee(cachedEmployee);
              setAuthJourney(cachedEmployee ? 'home' : 'login');
              setAuthStartupNotice('');
            } else if (!employeeRef.current) {
              setAuthStartupNotice('Không thể kiểm tra phiên làm việc lúc này.');
            }
            setAuthReady(true);
          }
        }
      })();

      validationInFlightRef.current = task;
      void task.finally(() => {
        if (validationInFlightRef.current === task) validationInFlightRef.current = null;
      });
      return task;
    };

    retryValidationRef.current = () => { void validateSession(); };

    // Fast boot: restore only the minimal, non-authoritative identity snapshot for
    // immediate presentation. The server profile validation below remains mandatory;
    // the snapshot intentionally contains no role, employee code, or permissions.
    if (navigator.onLine && supabaseClient) {
      const cachedEmployee = readSession();
      if (cachedEmployee) {
        setEmployee(cachedEmployee);
        setAuthJourney('home');
        setAuthStartupNotice('');
        setAuthReady(true);
      }
    }

    void validateSession();
    let wasOffline = !navigator.onLine;
    let onlineValidationTimer: number | null = null;
    const handleOffline = () => {
      wasOffline = true;
      if (onlineValidationTimer !== null) {
        window.clearTimeout(onlineValidationTimer);
        onlineValidationTimer = null;
      }
    };
    const handleOnline = () => {
      // The browser may emit repeated online events while already connected.
      // Revalidate only after a real offline -> online transition.
      if (!wasOffline) return;
      wasOffline = false;
      if (onlineValidationTimer !== null) window.clearTimeout(onlineValidationTimer);
      onlineValidationTimer = window.setTimeout(() => {
        onlineValidationTimer = null;
        void validateSession();
      }, 350);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      validationController.abort();
      if (onlineValidationTimer !== null) window.clearTimeout(onlineValidationTimer);
      validationInFlightRef.current = null;
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      retryValidationRef.current = () => undefined;
    };
  }, []);

  useEffect(() => {
    if (!employee) return;

    // Local Feature consumers depend on the authenticated app runtime and local
    // Shared Cache, not on Supabase availability or a mounted Feature route.
    const stopDatasetEventBridge = startSharedDatasetEventBridge();
    const stopSeasonalCatalogSync = startSeasonalCatalogSync();
    const stopHamperCatalogSync = startHamperCatalogSync();
    const stopHamperCollectionSync = startHamperCollectionSync(supabaseClient);

    // Snapshot transfer still requires the authenticated Data API token. Keep
    // that network runtime separate from local cache reconciliation.
    const authClient = supabaseClient;
    let runtime: ReturnType<typeof startSnapshotReleaseRuntime> | null = null;
    let authSubscription: { unsubscribe: () => void } | null = null;
    if (authClient) {
      runtime = startSnapshotReleaseRuntime(async () => {
        const { data, error } = await authClient.auth.getSession();
        return error ? null : data.session?.access_token ?? null;
      });
      const { data: { subscription } } = authClient.auth.onAuthStateChange(() => {
        runtime?.reconnect();
      });
      authSubscription = subscription;
    }

    return () => {
      authSubscription?.unsubscribe();
      runtime?.stop();
      stopHamperCollectionSync();
      stopHamperCatalogSync();
      stopSeasonalCatalogSync();
      stopDatasetEventBridge();
    };
  }, [employee]);

  const reportBootHealthy = useCallback(() => {
    document.documentElement.dataset.retailosBootHealthy = 'true';
    navigator.serviceWorker?.controller?.postMessage({
      type: 'APP_BOOT_OK',
      buildId: __RETAILOS_BUILD_ID__,
    });
    window.dispatchEvent(new Event('retailos:boot-healthy'));
  }, []);

  const handleAuthenticated = useCallback((session: EmployeeSession, origin?: MotionOrigin) => {
    saveSession(session);
    saveLastLoginName(session.name);
    setAuthStartupNotice('');
    setEmployee(session);
    setIdentityOrigin(origin ?? null);
    setAuthJourney('identity');
    setIsEnteringHome(false);
    setIsLeavingHome(false);
  }, []);

  const handleLogout = useCallback(() => {
    void signOutCurrentDevice();
    releaseCameraStream();
    setIsLeavingHome(true);
    window.setTimeout(() => {
      clearSession();
      clearLastLoginName();
      const finishLogout = () => {
        setEmployee(null);
        setIdentityOrigin(null);
        setAuthJourney('login');
        setIsLeavingHome(false);
        setIsEnteringHome(false);
      };
      void clearCachedModuleData().then(finishLogout).catch((error: unknown) => {
        console.error('Không thể xóa cache dữ liệu module khi đăng xuất:', error);
        finishLogout();
      });
    }, prefersReducedMotion ? MOTION_CONFIG.journey.logoutReducedExitMs : MOTION_CONFIG.journey.logoutExitMs);
  }, [prefersReducedMotion]);

  const handleInstall = useCallback(async () => {
    if (!deferredPromptRef.current) return;
    deferredPromptRef.current.prompt();
    await deferredPromptRef.current.userChoice;
    deferredPromptRef.current = null;
    setCanInstall(false);
  }, []);

  useEffect(() => {
    if (!employee) return;
    const department = getDepartment(employee.departmentId);
    if (!department) {
      clearSession();
      clearLastLoginName();
      setEmployee(null);
      setIdentityOrigin(null);
      setAuthJourney('login');
    }
  }, [employee]);

  useEffect(() => {
    if (authJourney === 'identity') {
      const timer = window.setTimeout(() => {
        setAuthJourney('home');
        setIsEnteringHome(true);
      }, prefersReducedMotion ? 0 : MOTION_CONFIG.journey.identityHoldMs);
      return () => window.clearTimeout(timer);
    }

    if (authJourney === 'home') {
      const timer = window.setTimeout(() => setIsEnteringHome(false), prefersReducedMotion ? 0 : MOTION_CONFIG.journey.homeArrivalMs);
      return () => window.clearTimeout(timer);
    }
  }, [authJourney, prefersReducedMotion]);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOffline(!navigator.onLine);
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      if (window.matchMedia('(display-mode: standalone)').matches) {
        setCanInstall(false);
        return;
      }
      setCanInstall(true);
    };

    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  useLayoutEffect(() => registerPwaUpdateBlocker('app-transition', () => {
    const { isEnteringHome: entering, isLeavingHome: leaving } = transitionStateRef.current;
    return entering || leaving
      ? 'RetailOS đang chuyển màn hình. Bản mới sẽ chờ xác nhận sau khi chuyển cảnh hoàn tất.'
      : null;
  }), []);

  useEffect(() => {
    if (!employee || authJourney === 'login') reportBootHealthy();
  }, [employee, authJourney, reportBootHealthy]);

  useEffect(() => {
    notifyPwaUpdateSafetyChanged();
  }, [isEnteringHome, isLeavingHome]);

  if (!authReady) return <div className="retailos-scene">
    <ExperienceBackground experience="login" />
    <div className="retailos-interface">
      <main className="login-experience" aria-live="polite">
        <p>Đang kiểm tra phiên làm việc…</p>
      </main>
    </div>
  </div>;

  if (!employee) return <div className="retailos-scene">
    <ExperienceBackground experience="login" />
    <div className="retailos-interface">
      {authStartupNotice && <div className="auth-startup-notice" role="status">
        <p>{authStartupNotice}</p>
        <button type="button" onClick={() => retryValidationRef.current()}>Thử kiểm tra lại</button>
      </div>}
      <LoginExperience onAuthenticated={handleAuthenticated} />
    </div>
  </div>;

  const department = getDepartment(employee.departmentId);
  if (!department) return <div className="retailos-scene">
    <ExperienceBackground experience="login" />
    <div className="retailos-interface">
      <LoginExperience onAuthenticated={handleAuthenticated} />
    </div>
  </div>;

  if (authJourney === 'login') {
    return <div className="retailos-scene">
      <ExperienceBackground experience="login" />
      <div className="retailos-interface">
        <LoginExperience onAuthenticated={handleAuthenticated} />
      </div>
    </div>;
  }

  return <>
    <AuthenticatedAppShell
      employee={employee}
      department={department}
      journey={authJourney}
      identityOrigin={identityOrigin}
      isEnteringHome={isEnteringHome}
      isLeavingHome={isLeavingHome}
      isOffline={isOffline}
      canInstall={canInstall}
      onInstall={handleInstall}
      onLogout={handleLogout}
      onBootReady={reportBootHealthy}
    />
  </>;
}
