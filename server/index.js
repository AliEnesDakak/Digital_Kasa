/**
 * Print Server — Express API for ESC/POS thermal receipt printing.
 *
 * Receives order data from the React frontend, converts it to ESC/POS
 * byte commands, and sends raw bytes to the USB printer via PowerShell
 * + Windows Spooler API (winspool.drv WritePrinter).
 *
 * Endpoints:
 *   POST /api/print-receipt  — Print a sales receipt
 *   POST /api/test-print     — Print a test page
 *   GET  /api/printers       — List installed Windows printers
 *   GET  /api/health         — Health check
 */

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');
const os      = require('os');
const { execFile, exec } = require('child_process');
const { buildReceipt, buildTestReceipt } = require('./escpos');
const { getDatabase, saveDatabase, getPrinterSettings, savePrinterSettings, DATA_DIR, EXCEL_FILE } = require('./database');

const app  = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Path to the PowerShell raw-print helper script
const PS_SCRIPT = path.join(__dirname, 'rawprint.ps1');

// ─── Raw Print Helper ─────────────────────────────────────────

/**
 * Send raw ESC/POS bytes to a named Windows printer.
 * Writes bytes to a temp file, then invokes rawprint.ps1 via PowerShell
 * which uses the Win32 Spooler API (WritePrinter) for RAW data type.
 *
 * @param {string} printerName — Windows printer queue name (e.g. "POS80")
 * @param {Buffer} data        — ESC/POS byte buffer
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
function sendToPrinter(printerName, data) {
  return new Promise((resolve) => {
    const tmpFile = path.join(os.tmpdir(), `receipt_${Date.now()}.bin`);

    // Write buffer to temp file
    try {
      fs.writeFileSync(tmpFile, data);
    } catch (err) {
      resolve({ success: false, error: `Gecici dosya olusturulamadi: ${err.message}` });
      return;
    }

    // Call PowerShell to send raw bytes to printer
    const args = [
      '-ExecutionPolicy', 'Bypass',
      '-NoProfile',
      '-File', PS_SCRIPT,
      '-PrinterName', printerName,
      '-FilePath', tmpFile,
    ];

    execFile('powershell.exe', args, { timeout: 15000 }, (error, stdout, stderr) => {
      // Clean up temp file
      try { fs.unlinkSync(tmpFile); } catch (_) { /* ignore */ }

      if (error) {
        console.error('[PrintServer] Yazici hatasi:', error.message);
        resolve({ success: false, error: stderr?.trim() || error.message });
        return;
      }

      const output = stdout.trim();
      if (output === 'OK') {
        console.log(`[PrintServer] Fis yazdirildi → ${printerName}`);
        resolve({ success: true });
      } else {
        console.error('[PrintServer] Yazici cevabi:', output);
        resolve({ success: false, error: output || 'Bilinmeyen yazici hatasi' });
      }
    });
  });
}

// ─── Printer Discovery ────────────────────────────────────────

/**
 * List printers installed on the Windows system via PowerShell.
 */
function listPrinters() {
  return new Promise((resolve) => {
    const cmd = 'powershell.exe -NoProfile -Command "Get-Printer | Select-Object -ExpandProperty Name"';
    exec(cmd, { timeout: 10000 }, (error, stdout) => {
      if (error) {
        resolve([]);
        return;
      }
      const printers = stdout.trim().split('\n').map(s => s.trim()).filter(Boolean);
      resolve(printers);
    });
  });
}

// ─── API Endpoints ────────────────────────────────────────────

/**
 * GET /api/printer-settings
 * Retrieve stored printer and receipt template settings.
 */
app.get('/api/printer-settings', (_req, res) => {
  try {
    const settings = getPrinterSettings();
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/printer-settings
 * Save printer and receipt template settings.
 */
app.post('/api/printer-settings', (req, res) => {
  try {
    const saved = savePrinterSettings(req.body || {});
    res.json({ success: true, settings: saved });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/print-receipt
 * Body: { order, orderNumber, ...settingsOverrides }
 */
app.post('/api/print-receipt', async (req, res) => {
  try {
    const { order, orderNumber } = req.body;

    if (!order || !order.items || order.items.length === 0) {
      return res.json({ success: false, error: 'Gecersiz siparis verisi' });
    }

    const savedSettings = getPrinterSettings();
    const config = {
      ...savedSettings,
      ...(req.body || {}),
    };

    const printer = config.printerName || 'POS80';
    const buffer  = buildReceipt(order, orderNumber || 1, config);

    const result = await sendToPrinter(printer, buffer);
    res.json(result);
  } catch (err) {
    console.error('[PrintServer] print-receipt error:', err);
    res.json({ success: false, error: err.message });
  }
});

/**
 * POST /api/test-print
 * Body: { ...settingsOverrides }
 */
app.post('/api/test-print', async (req, res) => {
  try {
    const savedSettings = getPrinterSettings();
    const config = {
      ...savedSettings,
      ...(req.body || {}),
    };

    const printer = config.printerName || 'POS80';
    const buffer  = buildTestReceipt(config);
    const result  = await sendToPrinter(printer, buffer);
    res.json(result);
  } catch (err) {
    console.error('[PrintServer] test-print error:', err);
    res.json({ success: false, error: err.message });
  }
});

/**
 * GET /api/printers
 * Returns the list of installed Windows printers.
 */
app.get('/api/printers', async (_req, res) => {
  try {
    const printers = await listPrinters();
    res.json({ success: true, printers });
  } catch {
    res.json({ success: true, printers: [] });
  }
});

/**
 * GET /api/health
 */
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Database & Excel Endpoints ───────────────────────────────

/**
 * GET /api/db
 * Return current database contents from disk.
 */
app.get('/api/db', (_req, res) => {
  try {
    const data = getDatabase();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/db/sync
 * Receives frontend state and persists it to database.json and kasa_veritabani.xlsx.
 */
app.post('/api/db/sync', (req, res) => {
  try {
    const payload = req.body || {};
    const result = saveDatabase(payload);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/db/excel
 * Download the generated kasa_veritabani.xlsx file.
 */
app.get('/api/db/excel', (_req, res) => {
  try {
    if (!fs.existsSync(EXCEL_FILE)) {
      // If file doesn't exist yet, generate from current DB
      const current = getDatabase();
      saveDatabase(current);
    }

    if (fs.existsSync(EXCEL_FILE)) {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="kasa_veritabani.xlsx"');
      return res.sendFile(EXCEL_FILE);
    } else {
      return res.status(404).json({ success: false, error: 'Excel dosyasi henuz olusturulmadi' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/db/open-folder
 * Open database folder in Windows File Explorer.
 */
app.post('/api/db/open-folder', (_req, res) => {
  try {
    exec(`explorer.exe "${DATA_DIR}"`, (error) => {
      if (error) {
        return res.json({ success: false, error: error.message });
      }
      res.json({ success: true, path: DATA_DIR });
    });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

// ─── Start ────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`[PrintServer] Sunucu calisiyor → http://localhost:${PORT}`);
  console.log(`[PrintServer] Veritabani dizini: ${DATA_DIR}`);
  console.log('[PrintServer] Hazir.');
});
