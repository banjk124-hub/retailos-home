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
import { createElement, StrictMode, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import HamperBuilder from '../../src/features/seasonal/hamper/HamperBuilder';
import { MotionBoundary, MotionProvider } from '../../src/shared/motion';
import { AppErrorBoundary } from '../../src/shared/components/AppErrorBoundary';
import { supabaseClient } from '../../src/features/auth/services/supabaseClient';
import { commitHamperCatalogCache } from '../../src/features/seasonal/hamper/hamperLocalStore';

function FixtureReady({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.getElementById('ready')!.textContent = 'ready';
  }, []);
  return children;
}

async function start() {
  if (!supabaseClient) throw new Error('Supabase auth client is not configured in the browser fixture.');
  const expectedOwnerId = sessionStorage.getItem('hamper-test-owner') || 'employee-a';
  const { data, error } = await supabaseClient.auth.getSession();
  if (error || data.session?.user.id !== expectedOwnerId) {
    throw new Error('The fixture employee session was not restored from local storage.');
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
    releaseId: 'vs01-fixture-release',
    snapshotDate: '2026-12-15',
    publishedAt: '2026-12-15T08:00:00.000Z',
    products: [{
      source: 'TỒN GIÁ',
      goldcode: '000123',
      name: 'Bơ lạt Anchor 200G',
      barcode: '8930001234567',
      stock: 1,
      imageUrl: 'https://example.com/hamper-broken-image.png',
      displayPriceRaw: '103500',
      searchText: 'bo lat anchor 200g 000123 8930001234567',
      catalogRowId: 'fixture-row-anchor-200g',
      catalogIdentityMode: 'goldcode-barcode',
      catalogIdentityAmbiguous: false,
      sourceRowNumber: 2,
      price: {
        valid: true,
        appliedPrice: 103500,
        regularPrice: 110000,
        promotionLabel: null,
        savingAmount: 6500,
        savingPercent: 5.909,
      },
    }, {
      source: 'TỒN GIÁ',
      goldcode: '000123',
      name: 'Bơ lạt Anchor 200G - dòng khác',
      barcode: '8930001234568',
      stock: 4,
      imageUrl: null,
      displayPriceRaw: '104000',
      searchText: 'bo lat anchor 200g dong khac 000123 8930001234568',
      catalogRowId: 'fixture-row-anchor-200g-alt',
      catalogIdentityMode: 'goldcode-barcode',
      catalogIdentityAmbiguous: false,
      sourceRowNumber: 3,
      price: {
        valid: true,
        appliedPrice: 104000,
        regularPrice: 110000,
        promotionLabel: null,
        savingAmount: 6000,
        savingPercent: 5.455,
      },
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
      createElement(FixtureReady, null, createElement(HamperBuilder, {
        isOffline: false,
        employeeName: 'Nhân viên thử',
        onBack: () => undefined,
      })),
    ),
  ))));
}

void start().catch((error) => {
  document.getElementById('ready')!.textContent = 'error';
  document.getElementById('ready')!.setAttribute('data-error', error instanceof Error ? error.message : String(error));
  throw error;
});
