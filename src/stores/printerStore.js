import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Printer settings store — persisted in localStorage.
 * Stores USB printer name, auto-print toggle, and receipt config.
 */
const usePrinterStore = create(
  persist(
    (set) => ({
      printerName: 'POS80',           // Windows printer queue name
      autoPrint: true,                 // Print receipt automatically after payment
      backendUrl: 'http://localhost:3001', // Print server URL
      storeName: 'Ally Cafe',          // Store name shown on receipt header
      paperWidth: 48,                  // Characters per line (48 for 80mm, 32 for 58mm)

      setPrinterName: (name) => set({ printerName: name }),
      setAutoPrint: (val) => set({ autoPrint: val }),
      setBackendUrl: (url) => set({ backendUrl: url }),
      setStoreName: (name) => set({ storeName: name }),
      setPaperWidth: (width) => set({ paperWidth: width }),
    }),
    {
      name: 'ally-cafe-printer',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export default usePrinterStore;
