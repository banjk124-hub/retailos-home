import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-400.css';
import '@fontsource/be-vietnam-pro/latin-500.css';
import '@fontsource/be-vietnam-pro/vietnamese-500.css';
import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/latin-700.css';
import '@fontsource/be-vietnam-pro/vietnamese-700.css';
import '@fontsource/be-vietnam-pro/latin-800.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import '@fontsource/be-vietnam-pro/latin-900.css';
import '@fontsource/be-vietnam-pro/vietnamese-900.css';
import '../../src/styles/base.css';
import '../../src/styles/responsive.css';
import '../../src/styles/theme.css';
import '../../src/styles/interactions.css';
import '../../src/styles/mobile-tuning.css';
import '../../src/styles/performance.css';
import '../../src/styles/adaptive-appearance.css';
import '../../src/styles/native-experience.css';
import '../../src/shared/brand/brand.css';
import '../../src/shared/motion/motion.css';
import '../../src/shared/navigation/LiquidDock.css';
import { createElement, Fragment, StrictMode, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ShellNavigationProvider, PersistentShellNavigation } from '../../src/platform/shell/shellNavigationContext';
import { JourneyControllerProvider, useJourneyController } from '../../src/platform/journey/JourneyControllerProvider';
import { ActivePageHost } from '../../src/platform/journey/ActivePageHost';
import { AuthenticatedShellPresentationRoot } from '../../src/platform/shell/AuthenticatedShellPresentationRoot';
import { MotionBoundary, MotionProvider } from '../../src/shared/motion';
import { AppErrorBoundary } from '../../src/shared/components/AppErrorBoundary';
import { ExperienceBackground } from '../../src/shared/components/ExperienceBackground';
import { getDepartment } from '../../src/shared/config/departments';
import type { EmployeeSession } from '../../src/shared/domain/employee';
import { supabaseClient } from '../../src/features/auth/services/supabaseClient';
import { commitHamperCatalogCache } from '../../src/features/seasonal/hamper/hamperLocalStore';

const employee: EmployeeSession = {
  name: 'Nhân viên kiểm thử',
  employeeCode: 'E-HMP-TEST',
  department: 'FMCG',
  departmentId: 'fmcg',
  signedInAt: new Date().toISOString(),
  role: 'staff',
  systemRole: 'employee',
};
const department = getDepartment('fmcg');
if (!department) throw new Error('Missing FMCG department fixture.');

function JourneyControls() {
  const journey = useJourneyController();
  return <button type="button" data-testid="open-tet-page" onClick={() => {
    void journey.dispatch({ kind: 'push', destination: { kind: 'seasonal', seasonalId: 'tet' } });
  }}>Mở không gian Tết</button>;
}

function FixtureReady({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.getElementById('ready')!.textContent = 'ready';
  }, []);
  return children;
}

async function start() {
  if (!supabaseClient) throw new Error('Supabase auth client is not configured in the browser fixture.');
  const expectedOwnerId = sessionStorage.getItem('hamper-test-owner') || 'employee-a';
  const initialAuth = await supabaseClient.auth.getSession();
  let session = initialAuth.data.session;
  let authError = initialAuth.error;
  if (!session) {
    const rawSession = localStorage.getItem('retailos.supabase.auth.v1');
    const stored = rawSession ? JSON.parse(rawSession) as { access_token?: string; refresh_token?: string } : null;
    if (stored?.access_token && stored.refresh_token) {
      const restored = await supabaseClient.auth.setSession({
        access_token: stored.access_token,
        refresh_token: stored.refresh_token,
      });
      session = restored.data.session;
      authError = restored.error;
    }
  }
  if (authError || session?.user.id !== expectedOwnerId) {
    throw new Error(`Fixture auth restore failed: expected ${expectedOwnerId}, received ${session?.user.id ?? 'no session'}; ${authError?.message ?? 'no auth error'}.`);
  }

  if (new URLSearchParams(location.search).get('reset') === '1') {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase('retailos-hamper-feature');
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error('Could not reset Hamper feature database.'));
      request.onblocked = () => reject(new Error('Hamper feature database reset was blocked.'));
    });
    history.replaceState({}, '', location.pathname);
  }

  await commitHamperCatalogCache({
    releaseId: '02c-auth-shell-fixture',
    snapshotDate: '2026-12-16',
    publishedAt: '2026-12-16T08:00:00.000Z',
    products: [{
      source: 'TỒN GIÁ',
      goldcode: '000123',
      name: 'Bơ lạt Anchor 200G',
      barcode: '8930001234567',
      stock: 12,
      imageUrl: null,
      displayPriceRaw: '103500',
      searchText: 'bo lat anchor 200g 000123 8930001234567',
      catalogRowId: 'fixture-row-anchor-200g',
      catalogIdentityMode: 'goldcode-barcode',
      catalogIdentityAmbiguous: false,
      sourceRowNumber: 2,
      price: { valid: true, appliedPrice: 103500, regularPrice: 110000, promotionLabel: null, savingAmount: 6500, savingPercent: 5.909 },
    }],
  });

  createRoot(document.getElementById('root')!).render(createElement(StrictMode, null,
    createElement(AppErrorBoundary, {
      onError: (error) => {
        document.getElementById('ready')!.textContent = 'error';
        document.getElementById('ready')!.setAttribute('data-error', error.message);
      },
    }, createElement(MotionProvider, null,
      createElement(MotionBoundary, null,
        createElement('div', { className: 'retailos-scene retailos-scene--authenticated' },
          createElement(ExperienceBackground, { experience: 'home' }),
          createElement('div', { className: 'retailos-interface' },
            createElement(ShellNavigationProvider, null,
              createElement(JourneyControllerProvider, null,
                createElement(FixtureReady, null,
                  createElement(Fragment, null,
                    createElement(JourneyControls),
                    createElement(AuthenticatedShellPresentationRoot, { platform: 'mobile' },
                      createElement(Fragment, null,
                        createElement(ActivePageHost, {
                          employee, department, onLogout: () => undefined,
                          isEnteringHome: false, isOffline: false, canInstall: false,
                          onInstall: () => undefined, onBootReady: () => undefined, platform: 'mobile',
                        }),
                        createElement(PersistentShellNavigation, { platform: 'mobile' }),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    )),
  ));
}

void start().catch((error) => {
  document.getElementById('ready')!.textContent = 'error';
  document.getElementById('ready')!.setAttribute('data-error', error instanceof Error ? error.message : String(error));
  throw error;
});
