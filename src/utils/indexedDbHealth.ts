export interface IndexedDbHealthStatus {
  ok: boolean;
  message?: string;
}

export async function checkIndexedDbHealth(timeoutMs = 3000): Promise<IndexedDbHealthStatus> {
  if (typeof indexedDB === 'undefined') {
    return {
      ok: false,
      message: 'IndexedDB is not supported in this environment.',
    };
  }

  const DB_NAME = '__renewra_idxdb_health_check__';
  return new Promise<IndexedDbHealthStatus>((resolve) => {
    let settled = false;

    const finish = (result: IndexedDbHealthStatus) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    const timer = setTimeout(() => {
      finish({ ok: false, message: 'IndexedDB health probe timed out.' });
    }, timeoutMs);

    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onerror = () => {
        clearTimeout(timer);
        finish({ ok: false, message: 'IndexedDB unavailable or blocked by browser settings.' });
      };
      request.onupgradeneeded = () => {
        /* no-op, this just ensures the DB opens */
      };
      request.onsuccess = (event) => {
        clearTimeout(timer);
        const db = (event.target as IDBOpenDBRequest).result;
        db.close();
        indexedDB.deleteDatabase(DB_NAME);
        finish({ ok: true });
      };
    } catch (error: any) {
      clearTimeout(timer);
      finish({ ok: false, message: error?.message || 'IndexedDB health check failed.' });
    }
  });
}
