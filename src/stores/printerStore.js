import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const DEFAULT_PRINTER_SETTINGS = {
  printerName: 'POS80',                 // Windows printer queue name (e.g. POS80, XP-80C)
  storeName: 'ALLY CAFE',              // İşletme Başlığı
  footerMessage: 'Tesekkur ederiz!',   // Alt Bilgi / Kapanış Mesajı
  itemFontSize: 'large',               // Legacy prop
  paperWidth: 48,                      // 48 (80mm) | 32 (58mm)
  showOrderNumber: true,               // Sipariş numarasını göster/gizle
  showDateTime: true,                  // Tarih ve saati göster/gizle
  showPaymentMethod: true,             // Ödeme yöntemini göster/gizle
  autoCut: true,                       // Fiş sonunda otomatik kağıt kes (Auto Cut)
  autoPrint: true,                     // Ödeme sonrası fiş otomatik yazdırılsın
  backendUrl: 'http://localhost:3001', // Print server backend URL

  // Maddelere özel font ayarları: 'normal' | 'bold' | 'double_height' | 'double'
  headerFont: 'double',                // İşletme Başlığı fontu
  orderNumberFont: 'bold',             // Sipariş No fontu
  dateTimeFont: 'normal',              // Tarih & Saat fontu
  itemFont: 'double',                  // Ürünler Listesi fontu
  totalFont: 'double_height',          // Toplam Tutarı fontu
  paymentFont: 'normal',               // Ödeme Yöntemi fontu
  footerFont: 'normal',                // Kapanış Mesajı fontu
};

/**
 * Printer and receipt template configuration store.
 * Persisted in localStorage and synchronized with backend database.json.
 */
const usePrinterStore = create(
  persist(
    (set, get) => ({
      ...DEFAULT_PRINTER_SETTINGS,

      setPrinterName: (printerName) => set({ printerName }),
      setStoreName: (storeName) => set({ storeName }),
      setFooterMessage: (footerMessage) => set({ footerMessage }),
      setItemFontSize: (itemFontSize) => set({
        itemFontSize,
        itemFont: itemFontSize === 'normal' ? 'normal' : 'double',
      }),
      setPaperWidth: (paperWidth) => set({ paperWidth: Number(paperWidth) }),
      setShowOrderNumber: (showOrderNumber) => set({ showOrderNumber }),
      setShowDateTime: (showDateTime) => set({ showDateTime }),
      setShowPaymentMethod: (showPaymentMethod) => set({ showPaymentMethod }),
      setAutoCut: (autoCut) => set({ autoCut }),
      setAutoPrint: (autoPrint) => set({ autoPrint }),
      setBackendUrl: (backendUrl) => set({ backendUrl }),

      // Specific font setters
      setHeaderFont: (headerFont) => set({ headerFont }),
      setOrderNumberFont: (orderNumberFont) => set({ orderNumberFont }),
      setDateTimeFont: (dateTimeFont) => set({ dateTimeFont }),
      setItemFont: (itemFont) => set({
        itemFont,
        itemFontSize: (itemFont === 'double' || itemFont === 'double_height') ? 'large' : 'normal',
      }),
      setTotalFont: (totalFont) => set({ totalFont }),
      setPaymentFont: (paymentFont) => set({ paymentFont }),
      setFooterFont: (footerFont) => set({ footerFont }),

      // Bulk update settings (e.g. when loaded from backend)
      setSettings: (newSettings) => set((state) => ({ ...state, ...newSettings })),

      // Reset to default settings
      resetDefaults: () => set(DEFAULT_PRINTER_SETTINGS),

      // Get clean config object for API requests
      getConfig: () => {
        const s = get();
        return {
          printerName: s.printerName,
          storeName: s.storeName,
          footerMessage: s.footerMessage,
          itemFontSize: s.itemFontSize,
          paperWidth: s.paperWidth,
          showOrderNumber: s.showOrderNumber,
          showDateTime: s.showDateTime,
          showPaymentMethod: s.showPaymentMethod,
          autoCut: s.autoCut,
          autoPrint: s.autoPrint,
          backendUrl: s.backendUrl,
          headerFont: s.headerFont,
          orderNumberFont: s.orderNumberFont,
          dateTimeFont: s.dateTimeFont,
          itemFont: s.itemFont,
          totalFont: s.totalFont,
          paymentFont: s.paymentFont,
          footerFont: s.footerFont,
        };
      },
    }),
    {
      name: 'ally-cafe-printer-v3',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export default usePrinterStore;
