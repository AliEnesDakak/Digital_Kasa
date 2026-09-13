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
let isSyncing = false;
let isInitialized = false;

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
 * Send current data to server to write database.json and kasa_veritabani.xlsx
 */
export async function syncToServerNow() {
  try {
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
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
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

  try {
    const res = await fetch(`${BACKEND_URL}/api/db`);
    if (res.ok) {
      const { success, data } = await res.json();
      if (success && data) {
        // Reconcile stock from server disk
        const currentStock = useStockStore.getState().items || [];
        if (Array.isArray(data.stock) && data.stock.length > 0) {
          if (currentStock.length === 0) {
            useStockStore.getState().setItems(data.stock);
          } else {
            useStockStore.getState().mergeServerStock(data.stock);
          }
        }

        // Auto-link any unlinked stock items against active menu
        const menuCategories = useMenuStore.getState().categories || [];
        const prods = useMenuStore.getState().products || {};
        const menuProducts = [];
        menuCategories.forEach(c => {
          (prods[c.id] || []).forEach(p => menuProducts.push(p));
        });
        if (menuProducts.length > 0) {
          useStockStore.getState().autoLinkMenuProducts(menuProducts);
        }

        // If server DB is empty, push initial state to disk immediately
        if ((!data.stock || data.stock.length === 0) && currentStock.length > 0) {
          syncToServerNow();
        } else if (!data.menu?.categories?.length) {
          syncToServerNow();
        }
      }
    }
  } catch (err) {
    console.warn('[DBSync] Ilk yukleme basarisiz, yerel veri kullaniliyor:', err.message);
  }

  // Subscribe to store updates to keep database.json and Excel always in sync
  useStockStore.subscribe(() => queueSync(1000));
  useMenuStore.subscribe(() => queueSync(1500));
  useHistoryStore.subscribe(() => queueSync(1000));
  useSessionStore.subscribe(() => queueSync(1500));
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
