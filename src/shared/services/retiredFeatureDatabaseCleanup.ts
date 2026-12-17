const RETIRED_DATABASES = ['retailos-hamper-feature'] as const;

/** Remove obsolete origin-local data after a platform update. */
export function retireObsoleteLocalDatabases(): () => void {
  if (typeof indexedDB === 'undefined') return () => undefined;
  let stopped = false;
  const retire = () => {
    if (stopped) return;
    for (const databaseName of RETIRED_DATABASES) {
      const request = indexedDB.deleteDatabase(databaseName);
      request.onerror = () => undefined;
      request.onblocked = () => undefined;
    }
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') retire();
  };
  retire();
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pageshow', retire);
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pageshow', retire);
  };
}
