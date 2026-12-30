const STORAGE_KEY = 'retailos:hamper-display-writer-id';
const LOCK_PREFIX = 'retailos:hamper-display-writer:';

function createWriterId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'display-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export type DisplayTabWriterIdentity = {
  writerId: string;
  release: () => void;
};

async function tryClaimWriterId(writerId: string): Promise<DisplayTabWriterIdentity | null> {
  if (typeof navigator === 'undefined' || !navigator.locks?.request) return null;

  let resolveAcquired!: (acquired: boolean) => void;
  let releaseLock!: () => void;
  const acquired = new Promise<boolean>((resolve) => { resolveAcquired = resolve; });
  const held = new Promise<void>((resolve) => { releaseLock = resolve; });
  const lockRequest = navigator.locks.request(
    LOCK_PREFIX + writerId,
    { mode: 'exclusive', ifAvailable: true },
    async (lock) => {
      resolveAcquired(Boolean(lock));
      if (lock) await held;
    },
  );

  const didAcquire = await acquired;
  if (!didAcquire) {
    await lockRequest;
    return null;
  }

  let released = false;
  return {
    writerId,
    release: () => {
      if (released) return;
      released = true;
      releaseLock();
      void lockRequest.catch(() => undefined);
    },
  };
}

/**
 * sessionStorage survives a same-tab reload, but browsers may clone it when a
 * tab is duplicated. The origin-wide Web Lock makes the persisted writer ID
 * exclusive to one live browsing context. A duplicate that inherits the ID
 * receives a fresh ID rather than sharing the active checkpoint lease.
 *
 * Browsers without Web Locks fail closed by assigning a fresh ID per document;
 * they lose instant same-tab reload continuity, but cannot share writer identity.
 */
export async function claimDisplayTabWriterIdentity(): Promise<DisplayTabWriterIdentity> {
  let storedId = '';
  try {
    storedId = sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    // Restricted storage contexts use an in-memory identity.
  }

  const preferredId = storedId || createWriterId();
  const preferred = await tryClaimWriterId(preferredId);
  if (preferred) {
    try { sessionStorage.setItem(STORAGE_KEY, preferred.writerId); } catch { /* in-memory lease remains valid */ }
    return preferred;
  }

  // No Web Locks support, or another tab already owns the cloned session ID.
  const replacementId = createWriterId();
  try { sessionStorage.setItem(STORAGE_KEY, replacementId); } catch { /* in-memory lease remains valid */ }
  const replacement = await tryClaimWriterId(replacementId);
  if (replacement) return replacement;

  // Web Locks unavailable: fresh-per-document identity is the safe fallback.
  return { writerId: replacementId, release: () => undefined };
}
