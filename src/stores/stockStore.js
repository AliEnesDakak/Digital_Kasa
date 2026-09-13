import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { normalizeText, isStockMatch } from '../utils/stockMatcher.js';

/**
 * Stock Store — Manages user-defined stock items and real-time inventory deductions.
 *
 * Each stock item:
 * {
 *   id: string,               // 'stk-timestamp'
 *   name: string,             // e.g. "Su 0.5L"
 *   productId: string | null, // Linked menu product ID (e.g. "su")
 *   productName: string,      // Linked menu product Name (e.g. "SU (0.5L)")
 *   quantity: number,         // Current inventory
 *   unit: string,             // 'Adet', 'Şişe', 'Kutu', 'Porsiyon', 'Paket', 'Kg', 'Litre'
 *   lowStockThreshold: number,// Alert threshold (default 10)
 *   costPrice: number,        // Unit cost in TL (optional)
 *   notes: string,
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

// Helper to build comprehensive multi-key lookup map for fast product lookup in POS ProductGrid
function buildStockMap(items = []) {
  const map = {};
  items.forEach(item => {
    const entry = {
      quantity: Number(item.quantity) || 0,
      lowStockThreshold: Number(item.lowStockThreshold) || 10,
      trackStock: true,
      unit: item.unit || 'Adet',
      name: item.name || '',
      stockId: item.id,
      productId: item.productId || null,
      productName: item.productName || '',
    };

    // 1. Map by stock item ID
    if (item.id) {
      map[item.id] = entry;
    }

    // 2. Map by linked productId & normalized productId
    if (item.productId) {
      map[item.productId] = entry;
      const normPid = normalizeText(item.productId);
      if (normPid) map[normPid] = entry;
    }

    // 3. Map by stock item name
    if (item.name) {
      map[item.name.trim().toLowerCase()] = entry;
      const normName = normalizeText(item.name);
      if (normName) map[normName] = entry;
    }

    // 4. Map by linked product name
    if (item.productName) {
      map[item.productName.trim().toLowerCase()] = entry;
      const normPName = normalizeText(item.productName);
      if (normPName) map[normPName] = entry;
    }
  });
  return map;
}

const useStockStore = create(
  persist(
    (set, get) => ({
      // Array of user-created stock items
      items: [],

      // Lookup map for ProductGrid (keyed by productId, names and normalized keys)
      stock: {},

      // Set items (e.g. from backend sync)
      setItems: (newItems) => {
        const items = Array.isArray(newItems) ? newItems : [];
        set({
          items,
          stock: buildStockMap(items),
        });
      },

      // Get stock entry for a given menu product (bulletproof matching)
      getStockForProduct: (product) => {
        if (!product) return null;
        const { stock, items } = get();

        // 1. Direct ID lookup
        if (product.id && stock[product.id]) {
          return stock[product.id];
        }

        // 2. Normalized name lookup
        const normName = normalizeText(product.name);
        if (normName && stock[normName]) {
          return stock[normName];
        }

        // 3. Raw lowercase name lookup
        const rawName = (product.name || '').trim().toLowerCase();
        if (rawName && stock[rawName]) {
          return stock[rawName];
        }

        // 4. Fallback search through items using robust isStockMatch
        const found = items.find(item => isStockMatch(item, product));
        if (found) {
          return {
            quantity: Number(found.quantity) || 0,
            lowStockThreshold: Number(found.lowStockThreshold) || 10,
            trackStock: true,
            unit: found.unit || 'Adet',
            name: found.name || '',
            stockId: found.id,
            productId: found.productId || product.id,
            productName: found.productName || product.name,
          };
        }

        return null;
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
          productName: (productName || '').trim(),
          quantity: Math.max(0, Number(quantity) || 0),
          unit: unit || 'Adet',
          lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 10),
          costPrice: Math.max(0, Number(costPrice) || 0),
          notes: (notes || '').trim(),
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
            name: updates.name !== undefined ? updates.name.trim() : item.name,
            productId: updates.productId !== undefined ? (updates.productId || null) : item.productId,
            productName: updates.productName !== undefined ? updates.productName.trim() : item.productName,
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
        let matched = false;
        const updatedItems = get().items.map(item => {
          if (item.id === idOrProductId || item.productId === idOrProductId) {
            matched = true;
            return {
              ...item,
              quantity: Math.max(0, Number(quantity)),
              updatedAt: now,
            };
          }
          return item;
        });

        if (matched) {
          set({
            items: updatedItems,
            stock: buildStockMap(updatedItems),
          });
        }
      },

      // Automatically decrease stock when order is paid
      decreaseStockBatch: (orderItems = []) => {
        if (!orderItems || orderItems.length === 0) return;
        const now = new Date().toISOString();
        let deductionsApplied = false;

        const updatedItems = get().items.map(stockItem => {
          let totalDeduction = 0;

          orderItems.forEach(sold => {
            if (isStockMatch(stockItem, sold)) {
              totalDeduction += Number(sold.qty) || 1;
            }
          });

          if (totalDeduction > 0) {
            deductionsApplied = true;
            return {
              ...stockItem,
              quantity: Math.max(0, stockItem.quantity - totalDeduction),
              updatedAt: now,
            };
          }

          return stockItem;
        });

        if (deductionsApplied) {
          set({
            items: updatedItems,
            stock: buildStockMap(updatedItems),
          });
        }
      },

      // Restore stock when an order is reopened / cancelled
      increaseStockBatch: (orderItems = []) => {
        if (!orderItems || orderItems.length === 0) return;
        const now = new Date().toISOString();
        let additionsApplied = false;

        const updatedItems = get().items.map(stockItem => {
          let totalAddition = 0;

          orderItems.forEach(sold => {
            if (isStockMatch(stockItem, sold)) {
              totalAddition += Number(sold.qty) || 1;
            }
          });

          if (totalAddition > 0) {
            additionsApplied = true;
            return {
              ...stockItem,
              quantity: stockItem.quantity + totalAddition,
              updatedAt: now,
            };
          }

          return stockItem;
        });

        if (additionsApplied) {
          set({
            items: updatedItems,
            stock: buildStockMap(updatedItems),
          });
        }
      },

      // Automatically auto-heal and link missing productIds for stock items using menu list
      autoLinkMenuProducts: (menuProductList = []) => {
        if (!Array.isArray(menuProductList) || menuProductList.length === 0) return;
        const now = new Date().toISOString();
        let changed = false;

        const updatedItems = get().items.map(item => {
          if (item.productId) return item; // Already linked

          // Try to find a matching product from menu
          const match = menuProductList.find(p => isStockMatch(item, p));
          if (match) {
            changed = true;
            return {
              ...item,
              productId: match.id,
              productName: match.name,
              updatedAt: now,
            };
          }
          return item;
        });

        if (changed) {
          set({
            items: updatedItems,
            stock: buildStockMap(updatedItems),
          });
        }
      },

      // 1-Click Import: Add all missing menu products to stock tracking
      importAllMenuProducts: (categories = [], products = {}) => {
        const now = new Date().toISOString();
        const currentItems = [...get().items];
        let addedCount = 0;

        categories.forEach(cat => {
          const catProducts = products[cat.id] || [];
          catProducts.forEach(prod => {
            // Check if product is already tracked
            const exists = currentItems.some(item => isStockMatch(item, prod));
            if (!exists) {
              const newItem = {
                id: `stk-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                name: prod.name,
                productId: prod.id,
                productName: prod.name,
                quantity: 100, // Default generous stock
                unit: 'Adet',
                lowStockThreshold: 10,
                costPrice: 0,
                notes: `${cat.name} kategorisinden otomatik eklendi`,
                createdAt: now,
                updatedAt: now,
              };
              currentItems.push(newItem);
              addedCount++;
            }
          });
        });

        if (addedCount > 0) {
          set({
            items: currentItems,
            stock: buildStockMap(currentItems),
          });
        }

        return addedCount;
      },

      // Merge server stock into local stock (reconciliation)
      mergeServerStock: (serverItems = []) => {
        if (!Array.isArray(serverItems) || serverItems.length === 0) return;
        const currentItems = get().items || [];

        const itemMap = new Map();
        // First add all server items
        serverItems.forEach(s => {
          if (s && s.id) itemMap.set(s.id, s);
        });

        // Merge or add local items
        currentItems.forEach(l => {
          if (!l || !l.id) return;
          if (itemMap.has(l.id)) {
            const server = itemMap.get(l.id);
            const serverTime = new Date(server.updatedAt || 0).getTime();
            const localTime = new Date(l.updatedAt || 0).getTime();
            // Pick newer or preserve productId if local has it
            const preferred = localTime >= serverTime ? l : server;
            itemMap.set(l.id, {
              ...preferred,
              productId: preferred.productId || l.productId || server.productId || null,
              productName: preferred.productName || l.productName || server.productName || '',
            });
          } else {
            itemMap.set(l.id, l);
          }
        });

        const merged = Array.from(itemMap.values());
        set({
          items: merged,
          stock: buildStockMap(merged),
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
