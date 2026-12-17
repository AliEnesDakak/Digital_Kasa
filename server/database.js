/**
 * Database Module for Digital Kasa
 * Handles persistent storage via database.json and generates
 * comprehensive multi-sheet Microsoft Excel spreadsheets (kasa_veritabani.xlsx)
 * holding full 90-day business records (sales, revenue, expenses, stock, menu, analytics).
 */

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const EXCEL_FILE = path.join(DATA_DIR, 'kasa_veritabani.xlsx');

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_PRINTER_SETTINGS = {
  printerName: 'POS80',
  storeName: 'ALLY CAFE',
  footerMessage: 'Tesekkur ederiz!',
  itemFontSize: 'large',
  paperWidth: 48,
  showOrderNumber: true,
  showDateTime: true,
  showPaymentMethod: true,
  autoCut: true,
  autoPrint: true,

  // Item-by-item font settings
  headerFont: 'double',
  orderNumberFont: 'bold',
  dateTimeFont: 'normal',
  itemFont: 'double',
  totalFont: 'double_height',
  paymentFont: 'normal',
  footerFont: 'normal',
};

const DEFAULT_DB = {
  stock: [],
  menu: { categories: [], products: {} },
  orders: [],
  session: {
    dailyTotals: { cash: 0, creditCard: 0, accountTransfer: 0, other: 0 },
    expenses: [],
    expenseHistory: [],
    sessionOpenedAt: null,
  },
  settings: {
    printer: DEFAULT_PRINTER_SETTINGS,
  },
  lastUpdated: new Date().toISOString(),
};

/**
 * Load database from disk
 */
function getDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return { ...DEFAULT_DB, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error('[DB] database.json okunurken hata:', err.message);
  }
  return DEFAULT_DB;
}

/**
 * Save database to disk and generate Excel file
 */
function saveDatabase(partialData) {
  try {
    const current = getDatabase();
    const cutoff = Date.now() - NINETY_DAYS_MS;

    // 1. Merge & purge Orders (keep 90 days)
    const orderMap = new Map();
    (current.orders || []).forEach(o => o.id && orderMap.set(o.id, o));
    (partialData.orders || []).forEach(o => o.id && orderMap.set(o.id, o));
    const mergedOrders = Array.from(orderMap.values())
      .filter(o => {
        const time = new Date(o.createdAt).getTime();
        return isNaN(time) ? true : time > cutoff;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // 2. Merge & purge Expenses (keep 90 days)
    const expenseMap = new Map();
    const curExpenses = current.session?.expenseHistory || current.session?.expenses || [];
    const inExpenses = partialData.session?.expenseHistory || partialData.session?.expenses || [];
    curExpenses.forEach(e => e.id && expenseMap.set(e.id, e));
    inExpenses.forEach(e => e.id && expenseMap.set(e.id, e));
    const mergedExpenses = Array.from(expenseMap.values())
      .filter(e => {
        const time = new Date(e.createdAt).getTime();
        return isNaN(time) ? true : time > cutoff;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // 3. Merge Stock
    const mergedStock = Array.isArray(partialData.stock) ? partialData.stock : current.stock || [];

    // 4. Merge Menu — never overwrite an existing saved menu with initial seed data
    const hasExistingMenu = Array.isArray(current.menu?.categories) && current.menu.categories.length > 0;
    const hasIncomingMenu = Array.isArray(partialData.menu?.categories) && partialData.menu.categories.length > 0;
    const isIncomingSeed = Boolean(partialData.menuIsSeed);

    let mergedMenu = current.menu || DEFAULT_DB.menu;
    if (hasIncomingMenu && (!hasExistingMenu || !isIncomingSeed)) {
      mergedMenu = partialData.menu;
    }

    // 5. Merge Session info
    const mergedSession = {
      ...(current.session || {}),
      ...(partialData.session || {}),
      expenses: partialData.session?.expenses || current.session?.expenses || [],
      expenseHistory: mergedExpenses,
    };

    // 6. Merge Settings (including printer)
    const mergedSettings = {
      ...(current.settings || {}),
      ...(partialData.settings || {}),
      printer: {
        ...DEFAULT_PRINTER_SETTINGS,
        ...(current.settings?.printer || {}),
        ...(partialData.settings?.printer || {}),
      },
    };

    const { menuIsSeed: _ignoreMenuIsSeed, ...cleanPartialData } = partialData || {};
    const updated = {
      ...current,
      ...cleanPartialData,
      stock: mergedStock,
      menu: mergedMenu,
      orders: mergedOrders,
      session: mergedSession,
      settings: mergedSettings,
      lastUpdated: new Date().toISOString(),
    };

    // Write JSON file
    fs.writeFileSync(DB_FILE, JSON.stringify(updated, null, 2), 'utf-8');

    // Generate Excel workbook
    generateExcel(updated);

    return { success: true, lastUpdated: updated.lastUpdated };
  } catch (err) {
    console.error('[DB] Kaydetme hatasi:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Generate comprehensive multi-sheet Excel file from database data
 */
function generateExcel(db) {
  try {
    const wb = XLSX.utils.book_new();
    const ordersList = Array.isArray(db.orders) ? db.orders : [];
    const allExpenses = db.session?.expenseHistory?.length
      ? db.session.expenseHistory
      : (db.session?.expenses || []);

    // ─────────────────────────────────────────────────────────────
    // Sheet 1: Kasa_Mali_Rapor (Günlük Gelir - Gider - Net Kâr Özeti)
    // ─────────────────────────────────────────────────────────────
    // Group orders and expenses by date (YYYY-MM-DD)
    const dayMap = new Map();

    ordersList.forEach(order => {
      const dateKey = order.createdAt ? order.createdAt.split('T')[0] : 'Bilinmeyen';
      if (!dayMap.has(dateKey)) {
        dayMap.set(dateKey, {
          date: dateKey,
          totalSales: 0,
          cash: 0,
          creditCard: 0,
          accountTransfer: 0,
          other: 0,
          totalExpenses: 0,
          orderCount: 0,
        });
      }
      const day = dayMap.get(dateKey);
      const total = Number(order.total) || 0;
      day.totalSales += total;
      day.orderCount += 1;

      const method = (order.paymentMethod || '').toLowerCase();
      if (method.includes('nakit') || method.includes('cash')) {
        day.cash += total;
      } else if (method.includes('kart') || method.includes('kredi') || method.includes('pos')) {
        day.creditCard += total;
      } else if (method.includes('cari')) {
        day.accountTransfer += total;
      } else {
        day.other += total;
      }
    });

    allExpenses.forEach(exp => {
      const dateKey = exp.createdAt ? exp.createdAt.split('T')[0] : 'Bilinmeyen';
      if (!dayMap.has(dateKey)) {
        dayMap.set(dateKey, {
          date: dateKey,
          totalSales: 0,
          cash: 0,
          creditCard: 0,
          accountTransfer: 0,
          other: 0,
          totalExpenses: 0,
          orderCount: 0,
        });
      }
      const day = dayMap.get(dateKey);
      day.totalExpenses += Number(exp.amount) || 0;
    });

    // Sort days descending
    const sortedDays = Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));

    let grandSales = 0, grandCash = 0, grandCard = 0, grandExpenses = 0, grandOrders = 0;

    const dailySummaryRows = sortedDays.map(d => {
      const netProfit = d.totalSales - d.totalExpenses;
      const avgTicket = d.orderCount > 0 ? (d.totalSales / d.orderCount).toFixed(2) : '0.00';

      grandSales += d.totalSales;
      grandCash += d.cash;
      grandCard += d.creditCard;
      grandExpenses += d.totalExpenses;
      grandOrders += d.orderCount;

      return {
        'Tarih': d.date,
        'Toplam Satış / Gelir (TL)': Number(d.totalSales.toFixed(2)),
        'Nakit Gelir (TL)': Number(d.cash.toFixed(2)),
        'Kredi Kartı Gelir (TL)': Number(d.creditCard.toFixed(2)),
        'Cariye Aktarılan (TL)': Number(d.accountTransfer.toFixed(2)),
        'Toplam Gider / Masraf (TL)': Number(d.totalExpenses.toFixed(2)),
        'Net Kasa / Kâr (TL)': Number(netProfit.toFixed(2)),
        'Fiş / Sipariş Adedi': d.orderCount,
        'Ortalama Fiş (TL)': Number(avgTicket),
      };
    });

    // Add overall totals row
    if (dailySummaryRows.length > 0) {
      dailySummaryRows.push({
        'Tarih': '══ TOPLAM GENEL ══',
        'Toplam Satış / Gelir (TL)': Number(grandSales.toFixed(2)),
        'Nakit Gelir (TL)': Number(grandCash.toFixed(2)),
        'Kredi Kartı Gelir (TL)': Number(grandCard.toFixed(2)),
        'Cariye Aktarılan (TL)': 0,
        'Toplam Gider / Masraf (TL)': Number(grandExpenses.toFixed(2)),
        'Net Kasa / Kâr (TL)': Number((grandSales - grandExpenses).toFixed(2)),
        'Fiş / Sipariş Adedi': grandOrders,
        'Ortalama Fiş (TL)': grandOrders > 0 ? Number((grandSales / grandOrders).toFixed(2)) : 0,
      });
    }

    const wsDaily = XLSX.utils.json_to_sheet(
      dailySummaryRows.length ? dailySummaryRows : [{ 'Bilgi': 'Henüz kayıtlı satış veya gider bulunmuyor.' }]
    );
    XLSX.utils.book_append_sheet(wb, wsDaily, 'Kasa Mali Raporu');

    // ─────────────────────────────────────────────────────────────
    // Sheet 2: Satis_Gecmisi (90 Günlük Tüm Satış Fişleri)
    // ─────────────────────────────────────────────────────────────
    const orderRows = ordersList.map(order => {
      const itemsList = order.items || [];
      const itemsSummary = itemsList.map(i => `${i.qty || 1}x ${i.name}`).join(', ');
      const totalItemCount = itemsList.reduce((sum, i) => sum + (Number(i.qty) || 1), 0);

      return {
        'Sipariş / Fiş No': order.id || '-',
        'Tarih & Saat': order.createdAt ? new Date(order.createdAt).toLocaleString('tr-TR') : '-',
        'Ödeme Türü': order.paymentMethod || 'Nakit',
        'Toplam Tutar (TL)': Number(order.total) || 0,
        'Ürün Adedi': totalItemCount,
        'Satılan Kalemler': itemsSummary || '-',
      };
    });

    const wsOrders = XLSX.utils.json_to_sheet(
      orderRows.length ? orderRows : [{ 'Bilgi': 'Henüz tamamlanmış satış bulunmuyor.' }]
    );
    XLSX.utils.book_append_sheet(wb, wsOrders, 'Satış Geçmişi (90 Gün)');

    // ─────────────────────────────────────────────────────────────
    // Sheet 3: Satilan_Urun_Detay (Ürün Bazlı Satış Kalemleri)
    // ─────────────────────────────────────────────────────────────
    const itemizedRows = [];
    ordersList.forEach(order => {
      const dateStr = order.createdAt ? new Date(order.createdAt).toLocaleString('tr-TR') : '-';
      (order.items || []).forEach(item => {
        const qty = Number(item.qty) || 1;
        const price = Number(item.price) || 0;
        itemizedRows.push({
          'Sipariş No': order.id || '-',
          'Tarih & Saat': dateStr,
          'Ürün Adı': item.name || '-',
          'Satılan Miktar': qty,
          'Birim Fiyat (TL)': price,
          'Satır Toplamı (TL)': qty * price,
          'Ödeme Türü': order.paymentMethod || 'Nakit',
        });
      });
    });

    const wsItemized = XLSX.utils.json_to_sheet(
      itemizedRows.length ? itemizedRows : [{ 'Bilgi': 'Henüz ürün satışı bulunmuyor.' }]
    );
    XLSX.utils.book_append_sheet(wb, wsItemized, 'Satılan Ürün Detay');

    // ─────────────────────────────────────────────────────────────
    // Sheet 4: Gider_ve_Harcamalar (90 Günlük Gider Kayıtları)
    // ─────────────────────────────────────────────────────────────
    const expenseRows = allExpenses.map(exp => ({
      'Gider No': exp.id,
      'Tarih & Saat': exp.createdAt ? new Date(exp.createdAt).toLocaleString('tr-TR') : '-',
      'Gider / Harcama Açıklaması': exp.description || '-',
      'Tutar (TL)': Number(exp.amount) || 0,
    }));

    const wsExpenses = XLSX.utils.json_to_sheet(
      expenseRows.length ? expenseRows : [{ 'Bilgi': 'Kayıtlı gider bulunmuyor.' }]
    );
    XLSX.utils.book_append_sheet(wb, wsExpenses, 'Gider ve Harcamalar');

    // ─────────────────────────────────────────────────────────────
    // Sheet 5: Stok_ve_Envanter (Mevcut Stok Durumu)
    // ─────────────────────────────────────────────────────────────
    const stockList = Array.isArray(db.stock) ? db.stock : [];
    const stockRows = stockList.map(item => {
      const qty = Number(item.quantity) || 0;
      const threshold = Number(item.lowStockThreshold) || 10;
      const cost = Number(item.costPrice) || 0;
      let status = 'YETERLİ';
      if (qty <= 0) status = 'TÜKENDİ';
      else if (qty <= threshold) status = 'AZ KALDI';

      return {
        'Stok Kodu': item.id || '-',
        'Ürün / Malzeme Adı': item.name || '-',
        'Bağlı Menü Ürünü': item.productName || item.productId || 'Bağlantısız',
        'Mevcut Miktar': qty,
        'Birim': item.unit || 'Adet',
        'Kritik Eşik': threshold,
        'Stok Durumu': status,
        'Birim Alış (TL)': cost,
        'Toplam Stok Değeri (TL)': qty * cost,
        'Son Güncelleme': item.updatedAt ? new Date(item.updatedAt).toLocaleString('tr-TR') : '-',
      };
    });

    const wsStock = XLSX.utils.json_to_sheet(
      stockRows.length ? stockRows : [{ 'Bilgi': 'Henüz stok kalemi eklenmemiş.' }]
    );
    XLSX.utils.book_append_sheet(wb, wsStock, 'Stok ve Envanter');

    // ─────────────────────────────────────────────────────────────
    // Sheet 6: Menu_ve_Fiyatlar (Aktif Menü ve Fiyat Listesi)
    // ─────────────────────────────────────────────────────────────
    const menuRows = [];
    const categories = db.menu?.categories || [];
    const products = db.menu?.products || {};

    categories.forEach(cat => {
      const catProducts = products[cat.id] || [];
      catProducts.forEach(prod => {
        menuRows.push({
          'Kategori': cat.name,
          'Ürün Kodu': prod.id,
          'Ürün Adı': prod.name,
          'Satış Fiyatı (TL)': prod.price,
        });
      });
    });

    const wsMenu = XLSX.utils.json_to_sheet(
      menuRows.length ? menuRows : [{ 'Bilgi': 'Menü listesi boş.' }]
    );
    XLSX.utils.book_append_sheet(wb, wsMenu, 'Menü ve Fiyatlar');

    // ─────────────────────────────────────────────────────────────
    // Sheet 7: Urun_Satis_Analizi (En Çok Satan Ürünler Performansı)
    // ─────────────────────────────────────────────────────────────
    const productStats = new Map();
    ordersList.forEach(order => {
      (order.items || []).forEach(item => {
        const name = item.name || 'Bilinmeyen';
        const qty = Number(item.qty) || 1;
        const revenue = (Number(item.price) || 0) * qty;

        if (!productStats.has(name)) {
          productStats.set(name, {
            name,
            totalQty: 0,
            totalRevenue: 0,
            orderCount: 0,
            lastSold: order.createdAt,
          });
        }
        const stat = productStats.get(name);
        stat.totalQty += qty;
        stat.totalRevenue += revenue;
        stat.orderCount += 1;
        if (!stat.lastSold || new Date(order.createdAt) > new Date(stat.lastSold)) {
          stat.lastSold = order.createdAt;
        }
      });
    });

    const rankingRows = Array.from(productStats.values())
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .map((p, idx) => ({
        'Sıra': idx + 1,
        'Ürün Adı': p.name,
        'Toplam Satılan Adet': p.totalQty,
        'Toplam Ciro (TL)': Number(p.totalRevenue.toFixed(2)),
        'Satıldığı Sipariş Adedi': p.orderCount,
        'Son Satış Tarihi': p.lastSold ? new Date(p.lastSold).toLocaleString('tr-TR') : '-',
      }));

    const wsRanking = XLSX.utils.json_to_sheet(
      rankingRows.length ? rankingRows : [{ 'Bilgi': 'Henüz satış analizi verisi yok.' }]
    );
    XLSX.utils.book_append_sheet(wb, wsRanking, 'Ürün Satış Analizi');

    // Write workbook to file
    XLSX.writeFile(wb, EXCEL_FILE);
    console.log('[DB] Kapsamli Excel veritabani guncellendi (7 sayfa):', EXCEL_FILE);
  } catch (err) {
    console.error('[DB] Excel olusturma hatasi:', err.message);
  }
}

/**
 * Get saved printer settings from database
 */
function getPrinterSettings() {
  const db = getDatabase();
  return {
    ...DEFAULT_PRINTER_SETTINGS,
    ...(db.settings?.printer || {}),
  };
}

/**
 * Save printer settings to database.json
 */
function savePrinterSettings(newSettings = {}) {
  const db = getDatabase();
  const currentPrinter = db.settings?.printer || {};
  const mergedPrinter = {
    ...DEFAULT_PRINTER_SETTINGS,
    ...currentPrinter,
    ...newSettings,
  };
  const updatedSettings = {
    ...(db.settings || {}),
    printer: mergedPrinter,
  };
  saveDatabase({ ...db, settings: updatedSettings });
  return mergedPrinter;
}

module.exports = {
  getDatabase,
  saveDatabase,
  getPrinterSettings,
  savePrinterSettings,
  DEFAULT_PRINTER_SETTINGS,
  DATA_DIR,
  DB_FILE,
  EXCEL_FILE,
};
