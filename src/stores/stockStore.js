import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Stock Store — Manages user-defined stock items.
 *
 * Each stock item:
 * {
 *   id: string,               // 'stk-timestamp'
 *   name: string,             // e.g. "Su 0.5L"
 *   productId: string | null, // Linked menu product ID (optional)
 *   productName: string,      // Linked menu product Name (optional)
 *   quantity: number,         // Current inventory
 *   unit: string,             // 'Adet', 'Şişe', 'Kutu', 'Porsiyon', 'Paket', 'Kg', 'Litre'
 *   lowStockThreshold: number,// Alert threshold (default 10)
 *   costPrice: number,        // Unit cost in TL (optional)
 *   notes: string,
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

// Helper to build stock map for fast product lookup in POS ProductGrid
function buildStockMap(items = []) {
  const map = {};
  items.forEach(item => {
    const entry = {
      quantity: item.quantity,
      lowStockThreshold: item.lowStockThreshold,
      trackStock: true,
      unit: item.unit,
      name: item.name,
      stockId: item.id,
    };
    if (item.productId) {
      map[item.productId] = entry;
    }
    // Also map by lowercase name so matching works even without explicit ID link
    if (item.name) {
      map[item.name.trim().toLowerCase()] = entry;
    }
  });
  return map;
}

const useStockStore = create(
  persist(
    (set, get) => ({
      // Array of user-created stock items
      items: [],

      // Lookup map for ProductGrid (keyed by productId or lowercase name)
      stock: {},

      // Set items (e.g. from backend sync)
      setItems: (newItems) => {
        const items = Array.isArray(newItems) ? newItems : [];
        set({
          items,
          stock: buildStockMap(items),
        });
      },

      // Add a new stock item
      addStockItem: ({
        name,
        productId = null,
        productName = '',
        quantity = 0,
        unit = 'Adet',
        lowStockThreshold = 10,
        costPrice = 0,
        notes = '',
      }) => {
        const now = new Date().toISOString();
        const newItem = {
          id: `stk-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          name: name.trim(),
          productId: productId || null,
          productName: productName.trim(),
          quantity: Math.max(0, Number(quantity) || 0),
          unit: unit || 'Adet',
          lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 10),
          costPrice: Math.max(0, Number(costPrice) || 0),
          notes: notes.trim(),
          createdAt: now,
          updatedAt: now,
        };

        const updatedItems = [...get().items, newItem];
        set({
          items: updatedItems,
          stock: buildStockMap(updatedItems),
        });

        return newItem;
      },

      // Update existing stock item
      updateStockItem: (id, updates) => {
        const now = new Date().toISOString();
        const updatedItems = get().items.map(item => {
          if (item.id !== id) return item;
          return {
            ...item,
            ...updates,
            quantity: updates.quantity !== undefined ? Math.max(0, Number(updates.quantity)) : item.quantity,
            lowStockThreshold: updates.lowStockThreshold !== undefined ? Math.max(0, Number(updates.lowStockThreshold)) : item.lowStockThreshold,
            costPrice: updates.costPrice !== undefined ? Math.max(0, Number(updates.costPrice)) : item.costPrice,
            updatedAt: now,
          };
        });

        set({
          items: updatedItems,
          stock: buildStockMap(updatedItems),
        });
      },

      // Delete a stock item
      removeStockItem: (id) => {
        const updatedItems = get().items.filter(item => item.id !== id);
        set({
          items: updatedItems,
          stock: buildStockMap(updatedItems),
        });
      },

      // Adjust quantity by amount (+ or -)
      adjustQuantity: (id, delta) => {
        const now = new Date().toISOString();
        const updatedItems = get().items.map(item => {
          if (item.id !== id) return item;
          const nextQty = Math.max(0, item.quantity + Number(delta));
          return {
            ...item,
            quantity: nextQty,
            updatedAt: now,
          };
        });

        set({
          items: updatedItems,
          stock: buildStockMap(updatedItems),
        });
      },

      // Directly set quantity
      setStock: (idOrProductId, quantity) => {
        const now = new Date().toISOString();
        const updatedItems = get().items.map(item => {
          if (item.id === idOrProductId || item.productId === idOrProductId) {
            return {
              ...item,
              quantity: Math.max(0, Number(quantity)),
              updatedAt: now,
            };
          }
          return item;
        });

        set({
          items: updatedItems,
          stock: buildStockMap(updatedItems),
        });
      },

      // Automatically decrease stock when order is paid
      decreaseStockBatch: (orderItems = []) => {
        if (!orderItems || orderItems.length === 0) return;
        const now = new Date().toISOString();

        const updatedItems = get().items.map(stockItem => {
          let totalDeduction = 0;

          orderItems.forEach(sold => {
            const soldId = sold.id;
            const soldName = (sold.name || '').trim().toLowerCase();
            const stockName = (stockItem.name || '').trim().toLowerCase();
            const linkedName = (stockItem.productName || '').trim().toLowerCase();

            // Match by product ID OR by item name
            const isMatch =
              (stockItem.productId && stockItem.productId === soldId) ||
              (stockName && stockName === soldName) ||
              (linkedName && linkedName === soldName);

            if (isMatch) {
              totalDeduction += Number(sold.qty) || 1;
            }
          });

          if (totalDeduction > 0) {
            return {
              ...stockItem,
              quantity: Math.max(0, stockItem.quantity - totalDeduction),
              updatedAt: now,
            };
          }

          return stockItem;
        });

        set({
          items: updatedItems,
          stock: buildStockMap(updatedItems),
        });
      },

      // Low stock items helper
      getLowStockItems: () => {
        return get().items.filter(item => item.quantity <= item.lowStockThreshold);
      },
    }),
    {
      name: 'ally-cafe-stock',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state && Array.isArray(state.items)) {
          state.stock = buildStockMap(state.items);
        }
      },
    }
  )
);

export default useStockStore;
