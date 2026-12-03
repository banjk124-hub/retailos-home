import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

declare const __RETAILOS_BUILD_ID__: string;
import LoginExperience from './features/auth/screens/LoginExperience';
import './styles/auth-journey.css';
import { clearLastLoginName, saveLastLoginName } from './features/auth/services/lastLoginStore';
import { clearSession, readSession, saveSession } from './features/auth/services/sessionStore';
import { getCurrentEmployeeProfile, signOutCurrentDevice, toEmployeeSession } from './features/auth/services/employeeAuthGateway';
import { supabaseClient } from './features/auth/services/supabaseClient';
import { clearCachedModuleData } from './features/data/moduleDataService';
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
  const [identityOrigin, setIdentityOrigin] = useState<MotionOrigin | null>(null);
  const [isEnteringHome, setIsEnteringHome] = useState(false);
  const [isLeavingHome, setIsLeavingHome] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const transitionStateRef = useRef({ isEnteringHome, isLeavingHome });
  transitionStateRef.current = { isEnteringHome, isLeavingHome };

  useEffect(() => {
    let cancelled = false;

    const validateSession = async () => {
      if (!supabaseClient) {
        const cachedEmployee = !navigator.onLine ? readSession() : null;
        if (!cachedEmployee) clearSession();
        if (!cancelled) {
          setEmployee(cachedEmployee);
          setAuthJourney(cachedEmployee ? 'home' : 'login');
          setAuthReady(true);
        }
        return;
      }

      try {
        const { data, error } = await supabaseClient.auth.getSession();
        const authSession = data.session;
        if (error || !authSession) {
          const cachedEmployee = !navigator.onLine ? readSession() : null;
          if (!cachedEmployee) clearSession();
          if (!cancelled) {
            setEmployee(cachedEmployee);
            setAuthJourney(cachedEmployee ? 'home' : 'login');
            setAuthReady(true);
          }
          return;
        }

        const profile = await getCurrentEmployeeProfile(authSession.access_token);
        const restoredEmployee = profile && !profile.must_change_password
          ? toEmployeeSession(profile)
          : null;

        if (!restoredEmployee) {
          await signOutCurrentDevice();
          clearSession();
          if (!cancelled) {
            setEmployee(null);
            setAuthJourney('login');
            setAuthReady(true);
          }
          return;
        }

        saveSession(restoredEmployee);
        if (!cancelled) {
          setEmployee(restoredEmployee);
          setAuthJourney('home');
          setAuthReady(true);
        }
      } catch {
        // Preserve the existing offline-first PWA behavior, but only as a last-known
        // local identity while the device has no network connection.
        const cachedEmployee = !navigator.onLine ? readSession() : null;
        if (!cancelled) {
          setEmployee(cachedEmployee);
          setAuthJourney(cachedEmployee ? 'home' : 'login');
          setAuthReady(true);
        }
      }
    };

    void validateSession();
    const handleOnline = () => { void validateSession(); };
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
    };
  }, []);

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

  return <AuthenticatedAppShell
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
  />;
}
