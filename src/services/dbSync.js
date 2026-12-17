/**
 * Database Sync Service
 * Connects frontend state with backend file-based storage (database.json & kasa_veritabani.xlsx).
 */

import useStockStore from '../stores/stockStore';
import useMenuStore from '../stores/menuStore';
import useHistoryStore from '../stores/historyStore';
import useSessionStore from '../stores/sessionStore';

const BACKEND_URL = 'http://localhost:3001';

let syncTimeout = null;
let isInitialized = false;
let isServerHydrated = false;
let isHydratingFromServer = false;
let hydratePromise = null;
let retryTimer = null;

/**
 * Gather current state from all stores for sync
 */
export function getCurrentState() {
  const stockItems = useStockStore.getState().items || [];
  const menuState = useMenuStore.getState();
  const orders = useHistoryStore.getState().orders || [];
  const sessionState = useSessionStore.getState();

  return {
    stock: stockItems,
    menu: {
      categories: menuState.categories || [],
      products: menuState.products || {},
    },
    menuIsSeed: Boolean(menuState.isSeedMenu),
    orders,
    session: {
      isSessionOpen: sessionState.isSessionOpen,
      sessionOpenedAt: sessionState.sessionOpenedAt,
      dailyTotals: sessionState.dailyTotals,
      dailyOrderCount: sessionState.dailyOrderCount,
      expenses: sessionState.expenses || [],
      expenseHistory: sessionState.expenseHistory || sessionState.expenses || [],
    },
  };
}

/**
 * Fetch database.json from backend and hydrate stores safely.
 * Existing server menu ALWAYS takes precedence over static src/data/menu.js seed data.
 */
async function hydrateFromServer() {
  if (hydratePromise) return hydratePromise;

  hydratePromise = (async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/db`);
      if (!res.ok) {
        throw new Error(`DB okuma hatasi: ${res.status}`);
      }

      const { success, data } = await res.json();
      if (!success || !data) {
        return false;
      }

      let needsInitialServerSeed = false;

      isHydratingFromServer = true;
      try {
        // 1. Hydrate menu from server disk if it already exists
        const serverCategories = data.menu?.categories;
        const serverProducts = data.menu?.products;
        if (Array.isArray(serverCategories) && serverCategories.length > 0) {
          useMenuStore.getState().setMenu(serverCategories, serverProducts || {});
        } else {
          // Server DB has no menu yet -> safe to seed on initial setup
          needsInitialServerSeed = true;
        }

        // 2. Reconcile stock from server disk
        const currentStock = useStockStore.getState().items || [];
        if (Array.isArray(data.stock) && data.stock.length > 0) {
          if (currentStock.length === 0) {
            useStockStore.getState().setItems(data.stock);
          } else {
            useStockStore.getState().mergeServerStock(data.stock);
          }
        } else if (currentStock.length > 0) {
          needsInitialServerSeed = true;
        }

        // 3. Auto-link any unlinked stock items against the active (hydrated) menu
        const menuCategories = useMenuStore.getState().categories || [];
        const prods = useMenuStore.getState().products || {};
        const menuProducts = [];
        menuCategories.forEach(c => {
          (prods[c.id] || []).forEach(p => menuProducts.push(p));
        });
        if (menuProducts.length > 0) {
          useStockStore.getState().autoLinkMenuProducts(menuProducts);
        }
      } finally {
        isHydratingFromServer = false;
      }

      isServerHydrated = true;
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }

      // Only push initial seed data to server when server DB is empty
      if (needsInitialServerSeed) {
        await syncToServerNow();
      }

      return true;
    } catch (err) {
      console.warn('[DBSync] Ilk yukleme basarisiz, yerel veri kullaniliyor:', err.message);
      return false;
    } finally {
      hydratePromise = null;
    }
  })();

  return hydratePromise;
}

/**
 * Send current data to server to write database.json and kasa_veritabani.xlsx
 */
export async function syncToServerNow() {
  try {
    // Never allow an unhydrated client (potentially holding static seed data)
    // to overwrite server/data/database.json before checking the server first.
    if (!isServerHydrated) {
      const hydrated = await hydrateFromServer();
      if (!hydrated) {
        return { success: false, error: 'Sunucu baglantisi bekleniyor' };
      }
    }

    const payload = getCurrentState();
    const res = await fetch(`${BACKEND_URL}/api/db/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Sync basarisiz: ${res.statusText}`);
    }

    const result = await res.json();
    if (result?.success) {
      useMenuStore.getState().markSeedConsumed();
    }
    return result;
  } catch (err) {
    // Fail silently or log for offline mode
    console.warn('[DBSync] Senkronizasyon basarisiz (sunucu kapali olabilir):', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Debounced sync to avoid excessive writes during rapid clicks or typing
 */
export function queueSync(delayMs = 1500) {
  if (isHydratingFromServer) return;
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    syncTimeout = null;
    syncToServerNow();
  }, delayMs);
}

/**
 * Initialize database sync
 * Fetches existing data on disk, populates stores if needed, and sets up listeners.
 */
export async function initDbSync() {
  if (isInitialized) return;
  isInitialized = true;

  const ok = await hydrateFromServer();
  if (!ok && !retryTimer) {
    // Retry periodically if backend was still booting when UI opened
    const scheduleRetry = () => {
      retryTimer = setTimeout(async () => {
        retryTimer = null;
        const done = await hydrateFromServer();
        if (!done) scheduleRetry();
      }, 2500);
    };
    scheduleRetry();
  }

  // Subscribe to store updates to keep database.json and Excel always in sync
  useStockStore.subscribe(() => queueSync(1000));
  useMenuStore.subscribe(() => queueSync(1500));
  useHistoryStore.subscribe(() => queueSync(1000));
  useSessionStore.subscribe(() => queueSync(1500));

  // Flush pending changes if tab is closed before debounce completes
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => {
      if (syncTimeout && isServerHydrated) {
        clearTimeout(syncTimeout);
        syncTimeout = null;
        const payload = JSON.stringify(getCurrentState());
        fetch(`${BACKEND_URL}/api/db/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    });
  }
}

/**
 * Trigger download of the generated Excel spreadsheet
 */
export function downloadExcelDatabase() {
  const url = `${BACKEND_URL}/api/db/excel`;
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kasa_veritabani.xlsx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Request server to open data folder in Windows Explorer
 */
export async function openDataFolder() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/db/open-folder`, { method: 'POST' });
    return await res.json();
  } catch (err) {
    console.error('[DBSync] Klasor acilamadi:', err);
    return { success: false, error: err.message };
  }
}
