import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Session store — manages daily POS session (open/close day).
 */
const useSessionStore = create(
  persist(
    (set, get) => ({
      isSessionOpen: true,
      sessionOpenedAt: new Date().toISOString(),

      // Running daily totals
      dailyTotals: {
        cash: 0,
        creditCard: 0,
        accountTransfer: 0, // Cariye aktarılan
        other: 0,
      },
      dailyOrderCount: 0,
      openTabs: 0,
      openTabsTotal: 0,

      // Current session expenses
      expenses: [],
      // 90-day persistent expense history
      expenseHistory: [],

      openSession: () => {
        set({
          isSessionOpen: true,
          sessionOpenedAt: new Date().toISOString(),
          dailyTotals: { cash: 0, creditCard: 0, accountTransfer: 0, other: 0 },
          dailyOrderCount: 0,
          openTabs: 0,
          openTabsTotal: 0,
          expenses: [],
          // Note: expenseHistory is preserved across sessions
        });
      },

      closeSession: () => {
        set({ isSessionOpen: false });
      },

      addSale: (amount, method) => {
        const { dailyTotals, dailyOrderCount } = get();
        const updated = { ...dailyTotals };
        switch (method) {
          case 'Nakit':
            updated.cash += amount;
            break;
          case 'Kredi Kartı':
            updated.creditCard += amount;
            break;
          case 'Cariye':
            updated.accountTransfer += amount;
            break;
          default:
            updated.other += amount;
        }
        set({
          dailyTotals: updated,
          dailyOrderCount: dailyOrderCount + 1,
        });
      },

      revertSale: (amount, method) => {
        const { dailyTotals, dailyOrderCount } = get();
        const updated = { ...dailyTotals };
        switch (method) {
          case 'Nakit':
            updated.cash = Math.max(0, updated.cash - amount);
            break;
          case 'Kredi Kartı':
            updated.creditCard = Math.max(0, updated.creditCard - amount);
            break;
          case 'Cariye':
            updated.accountTransfer = Math.max(0, updated.accountTransfer - amount);
            break;
          default:
            updated.other = Math.max(0, updated.other - amount);
        }
        set({
          dailyTotals: updated,
          dailyOrderCount: Math.max(0, dailyOrderCount - 1),
        });
      },

      getTotalSales: () => {
        const { dailyTotals } = get();
        return dailyTotals.cash + dailyTotals.creditCard + dailyTotals.accountTransfer + dailyTotals.other;
      },

      addExpense: (description, amount) => {
        const { expenses, expenseHistory = [] } = get();
        const now = new Date().toISOString();
        const newExpense = {
          id: `EXP-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          description: description.trim(),
          amount: Number(amount) || 0,
          createdAt: now,
        };

        // Purge records older than 90 days from history
        const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
        const filteredHistory = expenseHistory.filter(
          e => new Date(e.createdAt).getTime() > cutoff
        );

        set({
          expenses: [...expenses, newExpense],
          expenseHistory: [...filteredHistory, newExpense],
        });
      },

      removeExpense: (id) => {
        set({
          expenses: get().expenses.filter(e => e.id !== id),
          expenseHistory: (get().expenseHistory || []).filter(e => e.id !== id),
        });
      },

      getTotalExpenses: () => {
        return get().expenses.reduce((sum, e) => sum + e.amount, 0);
      },

      getAllExpenses: () => {
        return get().expenseHistory?.length ? get().expenseHistory : get().expenses;
      },
    }),
    {
      name: 'ally-cafe-session',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Auto-purge older than 90 days on rehydration
          const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
          if (Array.isArray(state.expenseHistory)) {
            state.expenseHistory = state.expenseHistory.filter(
              e => new Date(e.createdAt).getTime() > cutoff
            );
          } else if (Array.isArray(state.expenses)) {
            state.expenseHistory = [...state.expenses];
          }
        }
      },
    }
  )
);

export default useSessionStore;
