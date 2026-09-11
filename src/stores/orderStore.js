import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Order store — manages the active cart / ticket.
 */
const useOrderStore = create(
  persist(
    (set, get) => ({
      // Active cart items: [{ id, name, price, qty }]
      items: [],

      // Last completed order for "reopen" feature
      lastCompletedOrder: null,

      // Last payment info for success banner
      lastPayment: null,

      addItem: (product) => {
        const { items } = get();
        const existing = items.find(i => i.id === product.id);
        if (existing) {
          set({
            items: items.map(i =>
              i.id === product.id ? { ...i, qty: i.qty + 1 } : i
            ),
          });
        } else {
          set({ items: [...items, { ...product, qty: 1 }] });
        }
      },

      removeItem: (id) => {
        set({ items: get().items.filter(i => i.id !== id) });
      },

      incrementQty: (id) => {
        set({
          items: get().items.map(i =>
            i.id === id ? { ...i, qty: i.qty + 1 } : i
          ),
        });
      },

      decrementQty: (id) => {
        const { items } = get();
        const item = items.find(i => i.id === id);
        if (item && item.qty <= 1) {
          set({ items: items.filter(i => i.id !== id) });
        } else {
          set({
            items: items.map(i =>
              i.id === id ? { ...i, qty: i.qty - 1 } : i
            ),
          });
        }
      },

      clearOrder: () => {
        set({ items: [] });
      },

      processPayment: (method) => {
        const { items } = get();
        if (items.length === 0) return null;

        const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
        const order = {
          id: `ORD-${Date.now()}`,
          items: [...items],
          total,
          paymentMethod: method,
          createdAt: new Date().toISOString(),
        };

        set({
          items: [],
          lastCompletedOrder: order,
          lastPayment: { total, method },
        });

        return order;
      },

      reopenLastOrder: () => {
        const { lastCompletedOrder } = get();
        if (lastCompletedOrder) {
          set({
            items: [...lastCompletedOrder.items],
            lastCompletedOrder: null,
            lastPayment: null,
          });
        }
      },

      dismissPayment: () => {
        set({ lastPayment: null });
      },

      getTotal: () => {
        return get().items.reduce((sum, i) => sum + i.price * i.qty, 0);
      },
    }),
    {
      name: 'ally-cafe-order',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export default useOrderStore;
