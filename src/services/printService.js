/**
 * Frontend print service — communicates with the Node.js print backend.
 *
 * All functions are wrapped in try-catch so a printer failure never
 * crashes the POS application. Errors are returned as { success: false, error }.
 */

/**
 * Print a receipt for a completed order.
 *
 * @param {Object} order        – The completed order object from orderStore
 * @param {number} orderNumber  – Sequential daily order number
 * @param {Object} config       – Printer config from printerStore
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function printReceipt(order, orderNumber, config = {}) {
  const {
    backendUrl  = 'http://localhost:3001',
    printerName = 'POS80',
    storeName   = 'Ally Cafe',
    paperWidth  = 48,
  } = config;

  try {
    const response = await fetch(`${backendUrl}/api/print-receipt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order,
        orderNumber,
        printerName,
        storeName: storeName.toUpperCase(),
        paperWidth,
      }),
    });

    if (!response.ok) {
      return { success: false, error: `Sunucu hatası: ${response.status}` };
    }

    return await response.json();
  } catch (err) {
    // Network error — print server may not be running
    return {
      success: false,
      error: 'Yazıcı sunucusuna bağlanılamadı. Print Server çalışıyor mu?',
    };
  }
}

/**
 * Send a test print to verify printer connectivity.
 */
export async function testPrint(config = {}) {
  const {
    backendUrl  = 'http://localhost:3001',
    printerName = 'POS80',
    storeName   = 'Ally Cafe',
    paperWidth  = 48,
  } = config;

  try {
    const response = await fetch(`${backendUrl}/api/test-print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        printerName,
        storeName: storeName.toUpperCase(),
        paperWidth,
      }),
    });

    if (!response.ok) {
      return { success: false, error: `Sunucu hatası: ${response.status}` };
    }

    return await response.json();
  } catch (err) {
    return {
      success: false,
      error: 'Yazıcı sunucusuna bağlanılamadı. Print Server çalışıyor mu?',
    };
  }
}

/**
 * Fetch the list of installed Windows printers from the backend.
 */
export async function fetchPrinters(backendUrl = 'http://localhost:3001') {
  try {
    const response = await fetch(`${backendUrl}/api/printers`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.printers || [];
  } catch {
    return [];
  }
}
