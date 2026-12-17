/**
 * Frontend print service — communicates with the Node.js print backend.
 *
 * All functions are wrapped in try-catch so a printer failure never
 * crashes the POS application. Errors are returned as { success: false, error }.
 */

/**
 * Fetch saved printer settings from the backend database.
 */
export async function fetchPrinterSettings(backendUrl = 'http://localhost:3001') {
  try {
    const res = await fetch(`${backendUrl}/api/printer-settings`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.settings || null;
  } catch (err) {
    console.warn('[PrintService] Yazıcı ayarları sunucudan alınamadı:', err.message);
    return null;
  }
}

/**
 * Save printer settings to the backend database.
 */
export async function savePrinterSettingsApi(backendUrl = 'http://localhost:3001', settings = {}) {
  try {
    const res = await fetch(`${backendUrl}/api/printer-settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (!res.ok) {
      return { success: false, error: `Sunucu hatası: ${res.status}` };
    }
    return await res.json();
  } catch (err) {
    return {
      success: false,
      error: 'Sunucuya bağlanılamadı. Print Server çalışıyor mu?',
    };
  }
}

/**
 * Print a receipt for a completed order.
 *
 * @param {Object} order        – The completed order object from orderStore
 * @param {number} orderNumber  – Sequential daily order number
 * @param {Object} config       – Printer config from printerStore
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function printReceipt(order, orderNumber, config = {}) {
  const backendUrl = config.backendUrl || 'http://localhost:3001';

  try {
    const response = await fetch(`${backendUrl}/api/print-receipt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order,
        orderNumber,
        ...config,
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
 * Send a test print to verify printer connectivity and template layout.
 */
export async function testPrint(config = {}) {
  const backendUrl = config.backendUrl || 'http://localhost:3001';

  try {
    const response = await fetch(`${backendUrl}/api/test-print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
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
    const response = await fetch(`${backendUrl}/api/printers`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.printers || [];
  } catch {
    return [];
  }
}
