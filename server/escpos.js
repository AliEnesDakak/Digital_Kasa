/**
 * ESC/POS command builder for thermal receipt printers.
 * Generates raw byte buffers for Xprinter and compatible 80mm/58mm printers.
 * Turkish characters are sanitized to ASCII equivalents for maximum compatibility.
 */

// ─── ESC/POS Command Constants ────────────────────────────────

const CMD = {
  INIT: Buffer.from([0x1B, 0x40]),             // ESC @  — Initialize printer
  LF: Buffer.from([0x0A]),                    // Line feed
  ALIGN_LEFT: Buffer.from([0x1B, 0x61, 0x00]),       // ESC a 0
  ALIGN_CENTER: Buffer.from([0x1B, 0x61, 0x01]),       // ESC a 1
  ALIGN_RIGHT: Buffer.from([0x1B, 0x61, 0x02]),       // ESC a 2
  BOLD_ON: Buffer.from([0x1B, 0x45, 0x01]),       // ESC E 1
  BOLD_OFF: Buffer.from([0x1B, 0x45, 0x00]),       // ESC E 0
  FONT_NORMAL: Buffer.from([0x1D, 0x21, 0x00]),       // GS ! 0x00 — Normal size
  FONT_DOUBLE: Buffer.from([0x1D, 0x21, 0x11]),       // GS ! 0x11 — Double width + height
  FONT_DOUBLE_HEIGHT: Buffer.from([0x1D, 0x21, 0x01]),       // GS ! 0x01 — Double height only
  FONT_DOUBLE_WIDTH: Buffer.from([0x1D, 0x21, 0x10]),       // GS ! 0x10 — Double width only
  CUT_PAPER: Buffer.from([0x1D, 0x56, 0x42, 0x00]), // GS V 66 0 — Partial cut
  FEED_LINES: (n) => Buffer.from([0x1B, 0x64, n]),   // ESC d n — Feed n lines
};

// ─── Turkish Character Sanitization ───────────────────────────

const TURKISH_MAP = {
  'ş': 's', 'Ş': 'S',
  'ğ': 'g', 'Ğ': 'G',
  'ı': 'i', 'İ': 'I',
  'ü': 'u', 'Ü': 'U',
  'ö': 'o', 'Ö': 'O',
  'ç': 'c', 'Ç': 'C',
};

/**
 * Replace Turkish special characters with ASCII equivalents.
 * This avoids code page configuration issues across different printer models.
 */
function sanitizeTurkish(text) {
  return text.replace(/[şŞğĞıİüÜöÖçÇ]/g, ch => TURKISH_MAP[ch] || ch);
}

// ─── Text Formatting Helpers ──────────────────────────────────

/**
 * Create a line with left-aligned and right-aligned text columns.
 */
function lineLeftRight(left, right, totalWidth = 48) {
  const l = sanitizeTurkish(left);
  const r = sanitizeTurkish(right);
  const gap = totalWidth - l.length - r.length;
  if (gap < 1) return (l + ' ' + r).substring(0, totalWidth);
  return l + ' '.repeat(gap) + r;
}

// ─── Receipt Builders ─────────────────────────────────────────

/**
 * Build a kitchen / preparation order receipt as an ESC/POS byte buffer.
 * This is a simplified receipt designed for cooks — no prices, totals, or
 * payment info. Item lines are printed in double-width + double-height so
 * they can be read from a distance.
 *
 * @param {Object}  order        – { id, items: [{name, price, qty}], total, paymentMethod, createdAt }
 * @param {number}  orderNumber  – Sequential display number (e.g. daily counter)
 * @param {string}  storeName    – (unused, kept for API compat)
 * @param {number}  paperWidth   – Characters per line (48 for 80 mm, 32 for 58 mm)
 * @returns {Buffer} Ready-to-send ESC/POS byte buffer
 */
function buildReceipt(order, orderNumber = 1, storeName = 'ALLY CAFE', paperWidth = 48) {
  const parts = [];
  const sep = '-'.repeat(paperWidth);

  // Double-width mode halves the characters per line
  const doubleWidthCols = Math.floor(paperWidth / 2);

  const date = new Date(order.createdAt);
  const dateStr = date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  // ── Initialize
  parts.push(CMD.INIT);

  // ── 1. Order number (left-aligned, plain number)
  parts.push(CMD.ALIGN_LEFT);
  parts.push(CMD.BOLD_ON);
  parts.push(Buffer.from(sanitizeTurkish(`${orderNumber}\n`)));
  parts.push(CMD.BOLD_OFF);

  // ── 2. Title (centered, normal font)
  parts.push(CMD.ALIGN_CENTER);
  parts.push(CMD.BOLD_ON);
  parts.push(Buffer.from(sanitizeTurkish('Hizli siparis\n')));
  parts.push(CMD.BOLD_OFF);

  // ── 3. Date & Time (left-aligned, normal font)
  parts.push(CMD.ALIGN_LEFT);
  parts.push(Buffer.from(sanitizeTurkish(`TARIH:  ${dateStr}\n`)));
  parts.push(Buffer.from(sanitizeTurkish(`SAAT:   ${timeStr}\n`)));

  // ── 4. Separator
  parts.push(Buffer.from(sep + '\n'));

  // ── 5. Order items (DOUBLE WIDTH + DOUBLE HEIGHT for kitchen readability)
  parts.push(CMD.FONT_DOUBLE);  // GS ! 0x11 — double width + double height
  parts.push(CMD.BOLD_ON);

  order.items.forEach(item => {
    const name = sanitizeTurkish(item.name).toUpperCase();
    const qty = String(item.qty);

    // In double-width mode each char takes 2 columns, so we use doubleWidthCols
    // If the name fits in one line (with room for qty), print on one line
    const maxNameWidth = doubleWidthCols - qty.length - 1; // -1 for gap

    if (name.length <= maxNameWidth) {
      // Single line: name left, qty right
      const line = lineLeftRight(name, qty, doubleWidthCols);
      parts.push(Buffer.from(line + '\n'));
    } else {
      // Multi-line: wrap name, put qty on the first line's right side
      const firstPart = name.substring(0, maxNameWidth);
      const rest = name.substring(maxNameWidth);
      // First line with qty
      parts.push(Buffer.from(lineLeftRight(firstPart, qty, doubleWidthCols) + '\n'));
      // Remaining lines (wrap at doubleWidthCols)
      for (let i = 0; i < rest.length; i += doubleWidthCols) {
        const chunk = rest.substring(i, i + doubleWidthCols);
        parts.push(Buffer.from(chunk + '\n'));
      }
    }
  });

  // ── Reset font to normal
  parts.push(CMD.FONT_NORMAL);
  parts.push(CMD.BOLD_OFF);

  // ── 6. Feed & cut
  parts.push(CMD.FEED_LINES(3));
  parts.push(CMD.CUT_PAPER);

  return Buffer.concat(parts);
}

/**
 * Build a short test receipt to verify printer connectivity.
 */
function buildTestReceipt(storeName = 'ALLY CAFE', paperWidth = 48) {
  const parts = [];
  const sep = '-'.repeat(paperWidth);

  parts.push(CMD.INIT);

  parts.push(CMD.ALIGN_CENTER);
  parts.push(CMD.FONT_DOUBLE);
  parts.push(CMD.BOLD_ON);
  parts.push(Buffer.from(sanitizeTurkish(storeName) + '\n'));
  parts.push(CMD.FONT_NORMAL);
  parts.push(CMD.BOLD_OFF);

  parts.push(Buffer.from(sep + '\n'));
  parts.push(Buffer.from(sanitizeTurkish('YAZICI TEST FISI\n')));
  parts.push(Buffer.from(sanitizeTurkish('Baglanti basarili!\n')));
  parts.push(Buffer.from(sep + '\n'));

  const now = new Date();
  parts.push(Buffer.from(sanitizeTurkish(`Tarih: ${now.toLocaleDateString('tr-TR')}\n`)));
  parts.push(Buffer.from(sanitizeTurkish(`Saat:  ${now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}\n`)));

  parts.push(CMD.FEED_LINES(4));
  parts.push(CMD.CUT_PAPER);

  return Buffer.concat(parts);
}

module.exports = { buildReceipt, buildTestReceipt, sanitizeTurkish };
