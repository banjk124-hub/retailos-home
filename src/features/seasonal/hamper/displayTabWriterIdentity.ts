const STORAGE_KEY = 'retailos:hamper-display-writer-id';
const LOCK_PREFIX = 'retailos:hamper-display-writer:';

function createWriterId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'display-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

let documentIdentity: Promise<string> | null = null;

async function tryClaimWriterId(writerId: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.locks?.request) return false;

  let resolveAcquired!: (acquired: boolean) => void;
  const acquired = new Promise<boolean>((resolve) => { resolveAcquired = resolve; });
  void navigator.locks.request(
    LOCK_PREFIX + writerId,
    { mode: 'exclusive', ifAvailable: true },
    async (lock) => {
      resolveAcquired(Boolean(lock));
      // Keep the lock for this document's lifetime. The browser releases it
      // when the document is destroyed; component remounts must not release it.
      if (lock) await new Promise<void>(() => undefined);
    },
  ).catch(() => resolveAcquired(false));

  return acquired;
}

async function claimDocumentIdentity(): Promise<string> {
  let storedId = '';
  try {
    storedId = sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    // Restricted storage contexts use an in-memory identity.
  }

  const preferredId = storedId || createWriterId();
  if (await tryClaimWriterId(preferredId)) {
    try { sessionStorage.setItem(STORAGE_KEY, preferredId); } catch { /* in-memory lock remains valid */ }
    return preferredId;
  }

  // Another live tab owns the cloned sessionStorage identity, or Web Locks
  // are unavailable. Allocate a fresh per-document identity.
  const replacementId = createWriterId();
  try { sessionStorage.setItem(STORAGE_KEY, replacementId); } catch { /* in-memory identity remains unique */ }
  await tryClaimWriterId(replacementId);
  return replacementId;
}

/**
 * sessionStorage survives same-tab reload, but browsers may clone it when a
 * tab is duplicated. A Web Lock makes the persisted writer ID exclusive to
 * one live document. Cache the promise at module scope so React StrictMode
 * effect remounts cannot release/reacquire the same identity in one document.
 *
 * Browsers without Web Locks use a fresh ID per document. This is fail-closed
 * for ownership but may require explicit checkpoint recovery after reload.
 */
export function claimDisplayTabWriterIdentity(): Promise<string> {
  documentIdentity ??= claimDocumentIdentity();
  return documentIdentity;
}
