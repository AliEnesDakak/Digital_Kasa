import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { categories as defaultCategories, products as defaultProducts } from '../data/menu';

/**
 * Menu store — manages categories and products with persistence.
 * Initialized from static defaults, editable at runtime.
 */
const useMenuStore = create(
  persist(
    (set, get) => ({
      categories: defaultCategories,
      products: defaultProducts,

      // --- Category CRUD ---
      addCategory: (name, icon = '📁') => {
        const id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
        set(state => ({
          categories: [...state.categories, { id, name: name.toUpperCase(), icon }],
          products: { ...state.products, [id]: [] },
        }));
      },

      removeCategory: (categoryId) => {
        set(state => {
          const newProducts = { ...state.products };
          delete newProducts[categoryId];
          return {
            categories: state.categories.filter(c => c.id !== categoryId),
            products: newProducts,
          };
        });
      },

      updateCategory: (categoryId, updates) => {
        set(state => ({
          categories: state.categories.map(c =>
            c.id === categoryId ? { ...c, ...updates } : c
          ),
        }));
      },

      // --- Product CRUD ---
      addProduct: (categoryId, name, price) => {
        const id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: [...(state.products[categoryId] || []), { id, name: name.toUpperCase(), price }],
          },
        }));
      },

      removeProduct: (categoryId, productId) => {
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: (state.products[categoryId] || []).filter(p => p.id !== productId),
          },
        }));
      },

      updateProduct: (categoryId, productId, updates) => {
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: (state.products[categoryId] || []).map(p =>
              p.id === productId ? { ...p, ...updates } : p
            ),
          },
        }));
      },

      // Reset to defaults
      resetMenu: () => {
        set({ categories: defaultCategories, products: defaultProducts });
      },
    }),
    {
      name: 'ally-cafe-menu',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export default useMenuStore;
