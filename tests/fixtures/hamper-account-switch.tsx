import { createRoot } from 'react-dom/client';
import { JourneyControllerProvider, JourneyPageIdentityProvider } from '../../src/platform/journey/JourneyControllerProvider';
import { useHamperWorkspace } from '../../src/features/seasonal/hamper/useHamperWorkspace';
import { supabaseClient } from '../../src/features/auth/services/supabaseClient';

const client = supabaseClient as any;
if (!client) throw new Error('Hamper account-switch fixture requires the CI Supabase placeholder client.');

function makeSession(userId: string) {
  return {
    access_token: 'fixture-token-' + userId,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'fixture-refresh-' + userId,
    user: { id: userId, aud: 'authenticated', role: 'authenticated' },
  };
}

let currentSession = makeSession('employee-a');
const authListeners = new Set<(event: string, session: ReturnType<typeof makeSession>) => void>();

client.auth.getSession = async () => ({ data: { session: currentSession }, error: null });
client.auth.onAuthStateChange = (callback: (event: string, session: ReturnType<typeof makeSession>) => void) => {
  authListeners.add(callback);
  return {
    data: {
      subscription: {
        unsubscribe: () => authListeners.delete(callback),
      },
    },
  };
};
client.realtime.setAuth = () => undefined;
client.channel = () => {
  const channel: any = {
    on: () => channel,
    subscribe: () => channel,
  };
  return channel;
};
client.removeChannel = async () => 'ok';
client.rpc = async () => ({
  data: { asOf: new Date().toISOString(), hampers: [] },
  error: null,
});

let originalPut: IDBObjectStore['put'] | null = null;
let failureInjected = false;

(window as any).__hamperAccountSwitchFixture = {
  failNextWorkingStateWrite() {
    originalPut = IDBObjectStore.prototype.put;
    failureInjected = false;
    (IDBObjectStore.prototype as any).put = function (...args: any[]) {
      const request = originalPut!.apply(this, args as any);
      if (!failureInjected && this.name === 'working-state') {
        failureInjected = true;
        const transaction = this.transaction;
        queueMicrotask(() => {
          try { transaction.abort(); } catch { /* The transaction may already have completed. */ }
          (IDBObjectStore.prototype as any).put = originalPut;
        });
      }
      return request;
    };
  },
  switchToEmployeeB() {
    currentSession = makeSession('employee-b');
    for (const listener of authListeners) listener('SIGNED_IN', currentSession);
  },
  get failureInjected() {
    return failureInjected;
  },
};

function Harness() {
  const workspace = useHamperWorkspace({ isOffline: false, isPageActive: true });
  const state = {
    accountSwitchBlocked: workspace.accountSwitchBlocked,
    workspaceRestored: workspace.workspaceRestored,
    localDraftSaved: workspace.localDraftSaved,
    localDraftError: workspace.localDraftError,
    dirty: workspace.dirty,
    busy: workspace.busy,
    hamperName: workspace.hamperName,
    draftItems: workspace.draftItems,
    sharedHampers: workspace.sharedHampers,
  };

  return (
    <main>
      <pre data-testid="workspace-state">{JSON.stringify(state)}</pre>
      <button
        type="button"
        onClick={() => {
          workspace.setHamperName('Bản nháp của nhân viên A');
          workspace.addProduct({
            source: 'KHO',
            goldcode: '000123',
            name: 'Sản phẩm kiểm thử',
            barcode: '0893123',
            stock: 8,
            imageUrl: null,
            displayPriceRaw: 'THƯỜNG: 10.000đ',
            searchText: 'san pham kiem thu 000123',
            price: {
              valid: true,
              appliedPrice: 10000,
              regularPrice: null,
              promotionLabel: null,
              savingAmount: 0,
              savingPercent: 0,
            },
          });
        }}
      >
        Tạo bản nháp thử
      </button>
      {workspace.accountSwitchBlocked && (
        <button type="button" disabled={workspace.busy} onClick={() => void workspace.retryPendingAccountSwitch()}>
          Thử lưu bản nháp và tiếp tục
        </button>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <JourneyControllerProvider>
    <JourneyPageIdentityProvider identity={{ destinationKey: 'tet-hamper', instanceId: 'hamper-account-switch-fixture' }}>
      <Harness />
    </JourneyPageIdentityProvider>
  </JourneyControllerProvider>,
);
