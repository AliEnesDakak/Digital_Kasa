import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { purgeOldRecords } from '../utils/purgeOldRecords';

/**
 * History store — completed orders with 90-day auto-purge.
 */
const useHistoryStore = create(
  persist(
    (set, get) => ({
      orders: [],

      addOrder: (order) => {
        set({ orders: [...get().orders, order] });
      },

      purge: () => {
        set({ orders: purgeOldRecords(get().orders) });
      },

      getOrdersByDateRange: (startDate, endDate) => {
        return get().orders.filter(order => {
          const d = new Date(order.createdAt);
          return d >= startDate && d <= endDate;
        });
      },

      getDailySalesSummary: (days = 7) => {
        const { orders } = get();
        const now = new Date();
        const summary = [];

        for (let i = days - 1; i >= 0; i--) {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
          const dayEnd = new Date(dayStart);
          dayEnd.setDate(dayEnd.getDate() + 1);

          const dayOrders = orders.filter(o => {
            const d = new Date(o.createdAt);
            return d >= dayStart && d < dayEnd;
          });

          const total = dayOrders.reduce((sum, o) => sum + o.total, 0);
          summary.push({
            date: dayStart.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }),
            fullDate: dayStart.toISOString().split('T')[0],
            total,
            count: dayOrders.length,
          });
        }

        return summary;
      },
    }),
    {
      name: 'ally-cafe-history',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        // Auto-purge on app init
        if (state) {
          state.purge();
        }
      },
    }
  )
);

// Also set up periodic purge every hour
if (typeof window !== 'undefined') {
  setInterval(() => {
    useHistoryStore.getState().purge();
  }, 60 * 60 * 1000);
}

export default useHistoryStore;
