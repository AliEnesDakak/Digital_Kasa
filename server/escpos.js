/**
 * ESC/POS command builder for thermal receipt printers.
 * Generates raw byte buffers for Xprinter, POS80, XP-80C and compatible 80mm/58mm printers.
 * Turkish characters are sanitized to ASCII equivalents for maximum compatibility across all printer code pages.
 */

// ─── ESC/POS Command Constants ────────────────────────────────

const CMD = {
  INIT: Buffer.from([0x1B, 0x40]),                   // ESC @  — Initialize printer
  LF: Buffer.from([0x0A]),                          // Line feed
  ALIGN_LEFT: Buffer.from([0x1B, 0x61, 0x00]),             // ESC a 0
  ALIGN_CENTER: Buffer.from([0x1B, 0x61, 0x01]),           // ESC a 1
  ALIGN_RIGHT: Buffer.from([0x1B, 0x61, 0x02]),            // ESC a 2
  BOLD_ON: Buffer.from([0x1B, 0x45, 0x01]),             // ESC E 1
  BOLD_OFF: Buffer.from([0x1B, 0x45, 0x00]),            // ESC E 0
  FONT_NORMAL: Buffer.from([0x1D, 0x21, 0x00]),         // GS ! 0x00 — Normal size
  FONT_DOUBLE: Buffer.from([0x1D, 0x21, 0x11]),         // GS ! 0x11 — Double width + double height
  FONT_DOUBLE_HEIGHT: Buffer.from([0x1D, 0x21, 0x01]),  // GS ! 0x01 — Double height only
  FONT_DOUBLE_WIDTH: Buffer.from([0x1D, 0x21, 0x10]),   // GS ! 0x10 — Double width only
  CUT_PAPER: Buffer.from([0x1D, 0x56, 0x42, 0x00]),   // GS V 66 0 — Partial cut
  FEED_LINES: (n) => Buffer.from([0x1B, 0x64, n]),     // ESC d n — Feed n lines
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
 */
function sanitizeTurkish(text) {
  if (text == null) return '';
  return String(text).replace(/[şŞğĞıİüÜöÖçÇ]/g, ch => TURKISH_MAP[ch] || ch);
}

// ─── Font Application Helpers ─────────────────────────────────

/**
 * Apply designated ESC/POS font styling.
 * @param {Array} parts
 * @param {'normal' | 'bold' | 'double_height' | 'double'} fontType
 */
function applyFont(parts, fontType) {
  switch (fontType) {
    case 'double': // 2x Width & Height
      parts.push(CMD.FONT_DOUBLE);
      parts.push(CMD.BOLD_ON);
      break;
    case 'double_height': // 2x Height
      parts.push(CMD.FONT_DOUBLE_HEIGHT);
      parts.push(CMD.BOLD_ON);
      break;
    case 'double_width': // 2x Width
      parts.push(CMD.FONT_DOUBLE_WIDTH);
      parts.push(CMD.BOLD_ON);
      break;
    case 'bold': // Normal size + bold
      parts.push(CMD.FONT_NORMAL);
      parts.push(CMD.BOLD_ON);
      break;
    case 'normal':
    default:
      parts.push(CMD.FONT_NORMAL);
      parts.push(CMD.BOLD_OFF);
      break;
  }
}

/**
 * Reset font to standard normal size and unbold.
 */
function resetFont(parts) {
  parts.push(CMD.FONT_NORMAL);
  parts.push(CMD.BOLD_OFF);
}

// ─── Text Formatting Helpers ──────────────────────────────────

/**
 * Wrap text into multiple lines of at most `maxWidth` characters.
 * Breaks on spaces where possible; hard-breaks if a word exceeds maxWidth.
 */
function wrapText(text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    if (word.length > maxWidth) {
      // Hard-break an individual word that is longer than maxWidth
      if (current.length > 0) { lines.push(current); current = ''; }
      let remaining = word;
      while (remaining.length > maxWidth) {
        lines.push(remaining.substring(0, maxWidth));
        remaining = remaining.substring(maxWidth);
      }
      current = remaining;
    } else if (current.length === 0) {
      current = word;
    } else if (current.length + 1 + word.length <= maxWidth) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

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

/**
 * Format a number to currency string (e.g. "120.00 TL")
 */
function formatCurrency(amount) {
  const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  return num.toFixed(2) + ' TL';
}

// ─── Receipt Builders ─────────────────────────────────────────

/**
 * Build a complete thermal sales receipt as an ESC/POS byte buffer.
 * Supports individual font customization for each receipt section.
 */
function buildReceipt(order, orderNumber = 1, options = {}) {
  const {
    storeName = 'ALLY CAFE',
    footerMessage = 'Tesekkur ederiz!',
    itemFontSize = 'large',     // Fallback legacy prop
    paperWidth = 48,            // 48 for 80mm, 32 for 58mm
    showOrderNumber = true,
    showDateTime = true,
    showPaymentMethod = true,
    autoCut = true,

    // Granular item-by-item font settings
    headerFont = 'double',              // 'double' | 'double_height' | 'bold' | 'normal'
    orderNumberFont = 'bold',           // 'bold' | 'double_height' | 'double' | 'normal'
    dateTimeFont = 'normal',            // 'normal' | 'bold' | 'double_height'
    itemFont = (itemFontSize === 'normal' ? 'normal' : 'double'), // 'double' | 'double_height' | 'bold' | 'normal'
    totalFont = 'double_height',        // 'double_height' | 'double' | 'bold' | 'normal'
    paymentFont = 'normal',             // 'normal' | 'bold' | 'double_height'
    footerFont = 'normal',              // 'normal' | 'bold' | 'double_height' | 'double'
  } = options;

  const parts = [];
  const width = Number(paperWidth) === 32 ? 32 : 48;
  const doubleSep = '='.repeat(width);
  const singleSep = '-'.repeat(width);
  const doubleWidthCols = Math.floor(width / 2); // 24 for 80mm, 16 for 58mm

  const date = order?.createdAt ? new Date(order.createdAt) : new Date();
  const dateStr = date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  // 1. Initialize printer
  parts.push(CMD.INIT);

  // 2. Sipariş No (En üstte sola yaslı)
  if (showOrderNumber) {
    parts.push(CMD.ALIGN_LEFT);
    applyFont(parts, orderNumberFont);
    const orderCols = (orderNumberFont === 'double' || orderNumberFont === 'double_width') ? doubleWidthCols : width;
    parts.push(Buffer.from(sanitizeTurkish(`Siparis No: ${orderNumber}\n`)));
    resetFont(parts);
  }

  // 3. Ayraç: Çift çizgi
  parts.push(CMD.ALIGN_LEFT);
  resetFont(parts);
  parts.push(Buffer.from(doubleSep + '\n'));

  // 4. İşletme Başlığı (Ortalı)
  const displayTitle = sanitizeTurkish(storeName || 'ALLY CAFE').toUpperCase();
  parts.push(CMD.ALIGN_CENTER);
  applyFont(parts, headerFont);
  parts.push(Buffer.from(displayTitle + '\n'));
  resetFont(parts);

  // 5. Tarih & Saat (Çift çizgi altında ortalı)
  if (showDateTime) {
    parts.push(CMD.ALIGN_CENTER);
    applyFont(parts, dateTimeFont);
    parts.push(Buffer.from(sanitizeTurkish(`${dateStr}  ${timeStr}\n`)));
    resetFont(parts);
  }

  // 6. Ayraç: Tek çizgi
  parts.push(CMD.ALIGN_LEFT);
  resetFont(parts);
  parts.push(Buffer.from(singleSep + '\n'));

  // 7. Ürün Listesi
  const isDoubleItem = itemFont === 'double' || itemFont === 'double_width';
  const itemCols = isDoubleItem ? doubleWidthCols : width;
  const items = Array.isArray(order?.items) ? order.items : [];

  parts.push(CMD.ALIGN_LEFT);
  applyFont(parts, itemFont);

  items.forEach((item) => {
    const name = sanitizeTurkish(item.name || 'Urun').toUpperCase();
    const qty = item.qty || 1;
    const price = (item.price || 0) * qty;
    const priceStr = price.toFixed(2);
    const prefix = `${qty}x `;

    const maxSingleLineName = itemCols - priceStr.length - prefix.length - 1;

    if (name.length <= maxSingleLineName) {
      // Tek satıra sığıyor: "Nx ÜRÜN ADI          99.99"
      const left = `${prefix}${name}`;
      const line = lineLeftRight(left, priceStr, itemCols);
      parts.push(Buffer.from(line + '\n'));
    } else {
      // Uzun isim: kelime bazlı satır sarmalama
      // İlk satırda "Nx " prefix'i ile başla, sonraki satırlar girintili
      const firstLineMax = itemCols - prefix.length - priceStr.length - 1;
      const fullNameForWrap = name;
      const nameLines = wrapText(fullNameForWrap, itemCols - prefix.length);

      nameLines.forEach((nameLine, idx) => {
        const isLast = idx === nameLines.length - 1;
        if (isLast) {
          // Son satırda fiyat sağa yaslanır
          const left = (idx === 0 ? prefix : '   ') + nameLine;
          const line = lineLeftRight(left, priceStr, itemCols);
          parts.push(Buffer.from(line + '\n'));
        } else {
          // Ara satırlarda sadece isim, prefix girintisi ile
          const left = (idx === 0 ? prefix : '   ') + nameLine;
          parts.push(Buffer.from(left + '\n'));
        }
      });
    }
  });

  resetFont(parts);

  // 8. Ayraç: Tek çizgi
  parts.push(CMD.ALIGN_LEFT);
  resetFont(parts);
  parts.push(Buffer.from(singleSep + '\n'));

  // 9. Toplam & Ödeme
  const orderTotal = typeof order?.total === 'number' ? order.total : parseFloat(order?.total) || 0;
  const totalStr = formatCurrency(orderTotal);
  const isDoubleTotal = totalFont === 'double' || totalFont === 'double_width';
  const totalCols = isDoubleTotal ? doubleWidthCols : width;

  parts.push(CMD.ALIGN_LEFT);
  applyFont(parts, totalFont);
  const totalLine = lineLeftRight('TOPLAM:', totalStr, totalCols);
  parts.push(Buffer.from(totalLine + '\n'));
  resetFont(parts);

  // Ödeme Yöntemi
  if (showPaymentMethod) {
    const method = sanitizeTurkish(order?.paymentMethod || 'Kredi Karti');
    const isDoublePayment = paymentFont === 'double' || paymentFont === 'double_width';
    const payCols = isDoublePayment ? doubleWidthCols : width;

    parts.push(CMD.ALIGN_LEFT);
    applyFont(parts, paymentFont);
    const paymentLine = lineLeftRight('ODEME:', method, payCols);
    parts.push(Buffer.from(paymentLine + '\n'));
    resetFont(parts);
  }

  // 10. Kapanış Ayracı: Çift çizgi
  parts.push(CMD.ALIGN_LEFT);
  resetFont(parts);
  parts.push(Buffer.from(doubleSep + '\n'));

  // 11. Kapanış Mesajı (Ortalı)
  if (footerMessage) {
    parts.push(CMD.ALIGN_CENTER);
    applyFont(parts, footerFont);
    parts.push(Buffer.from(sanitizeTurkish(footerMessage) + '\n'));
    resetFont(parts);
  }

  // 12. Kağıt besleme & kesme
  parts.push(CMD.FEED_LINES(3));

  if (autoCut) {
    parts.push(CMD.CUT_PAPER);
  }

  return Buffer.concat(parts);
}

/**
 * Build a realistic test receipt based on user configurations.
 */
function buildTestReceipt(options = {}) {
  const sampleOrder = {
    id: 'TEST-' + Math.floor(1000 + Math.random() * 9000),
    createdAt: new Date().toISOString(),
    items: [
      { name: 'Filtre Kahve', qty: 2, price: 45.00 },
      { name: 'Cheesecake Dilim', qty: 1, price: 75.00 },
      { name: 'Su', qty: 1, price: 15.00 },
    ],
    total: 180.00,
    paymentMethod: 'Kredi Karti',
  };

  return buildReceipt(sampleOrder, 4, options);
}

module.exports = {
  buildReceipt,
  buildTestReceipt,
  sanitizeTurkish,
  applyFont,
  resetFont,
  CMD,
};
