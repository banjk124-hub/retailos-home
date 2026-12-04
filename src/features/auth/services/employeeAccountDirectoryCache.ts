import type { ManagedEmployeeAccount } from './employeeAuthGateway';

const DATABASE_NAME = 'retailos-auth-device-cache';
const STORE_NAME = 'account-directory';
const CACHE_KEY = 'owner-directory';

type CachedDirectory = {
  key: typeof CACHE_KEY;
  revision: string;
  accounts: ManagedEmployeeAccount[];
  cachedAt: number;
};

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
}

export async function readCachedEmployeeDirectory(): Promise<CachedDirectory | null> {
  const database = await openDatabase();
  if (!database) return null;
  return new Promise((resolve) => {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(CACHE_KEY);
    request.onsuccess = () => {
      const value = request.result as CachedDirectory | undefined;
      database.close();
      resolve(value && Array.isArray(value.accounts) && typeof value.revision === 'string' ? value : null);
    };
    request.onerror = () => { database.close(); resolve(null); };
  });
}

export async function writeCachedEmployeeDirectory(revision: string, accounts: ManagedEmployeeAccount[]): Promise<void> {
  const database = await openDatabase();
  if (!database) return;
  await new Promise<void>((resolve) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put({ key: CACHE_KEY, revision, accounts, cachedAt: Date.now() } satisfies CachedDirectory);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onerror = () => { database.close(); resolve(); };
    transaction.onabort = () => { database.close(); resolve(); };
  });
}

export async function clearCachedEmployeeDirectory(): Promise<void> {
  const database = await openDatabase();
  if (!database) return;
  await new Promise<void>((resolve) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(CACHE_KEY);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onerror = () => { database.close(); resolve(); };
    transaction.onabort = () => { database.close(); resolve(); };
  });
}
