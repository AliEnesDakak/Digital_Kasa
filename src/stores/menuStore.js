import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { categories as defaultCategories, products as defaultProducts } from '../data/menu.js';

/**
 * Menu store — manages categories and products with persistence.
 * Static defaults from src/data/menu.js are ONLY used as initial seed data
 * when neither server/data/database.json nor localStorage contains a menu.
 */
const MENU_STORAGE_KEY = 'ally-cafe-menu-v4';
const LEGACY_MENU_STORAGE_KEY = 'ally-cafe-menu';

function getInitialMenuSeed() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const currentRaw = window.localStorage.getItem(MENU_STORAGE_KEY);
      if (currentRaw) {
        const parsed = JSON.parse(currentRaw);
        const state = parsed?.state;
        if (Array.isArray(state?.categories) && state.categories.length > 0) {
          return {
            categories: state.categories,
            products: state.products || {},
            isSeedMenu: false,
          };
        }
      }

      const legacyRaw = window.localStorage.getItem(LEGACY_MENU_STORAGE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        const legacyState = parsed?.state;
        if (Array.isArray(legacyState?.categories) && legacyState.categories.length > 0) {
          return {
            categories: legacyState.categories,
            products: legacyState.products || {},
            isSeedMenu: false,
          };
        }
      }
    }
  } catch {
    // Ignore storage parse errors and fall back to seed defaults
  }

  return {
    categories: defaultCategories,
    products: defaultProducts,
    isSeedMenu: true,
  };
}

const initialSeed = getInitialMenuSeed();

const useMenuStore = create(
  persist(
    (set, get) => ({
      categories: initialSeed.categories,
      products: initialSeed.products,
      isSeedMenu: initialSeed.isSeedMenu,

      // Hydrate menu from backend database (server/data/database.json)
      setMenu: (categories, products) => {
        if (!Array.isArray(categories) || categories.length === 0) return;
        set({
          categories,
          products: products && typeof products === 'object' ? products : {},
          isSeedMenu: false,
        });
      },

      markSeedConsumed: () => {
        if (get().isSeedMenu) {
          set({ isSeedMenu: false });
        }
      },

      // --- Category CRUD ---
      addCategory: (name, icon = '📁') => {
        const id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
        set(state => ({
          categories: [...state.categories, { id, name: name.toUpperCase(), icon }],
          products: { ...state.products, [id]: [] },
          isSeedMenu: false,
        }));
      },

      removeCategory: (categoryId) => {
        set(state => {
          const newProducts = { ...state.products };
          delete newProducts[categoryId];
          return {
            categories: state.categories.filter(c => c.id !== categoryId),
            products: newProducts,
            isSeedMenu: false,
          };
        });
      },

      updateCategory: (categoryId, updates) => {
        set(state => ({
          categories: state.categories.map(c =>
            c.id === categoryId ? { ...c, ...updates } : c
          ),
          isSeedMenu: false,
        }));
      },

      // --- Category Reordering ---
      reorderCategories: (newCategories) => {
        set({ categories: newCategories, isSeedMenu: false });
      },

      moveCategory: (fromIndex, toIndex) => {
        const { categories } = get();
        if (toIndex < 0 || toIndex >= categories.length || fromIndex === toIndex) return;
        const updated = [...categories];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        set({ categories: updated, isSeedMenu: false });
      },

      moveCategoryByOffset: (categoryId, offset) => {
        const { categories, moveCategory } = get();
        const index = categories.findIndex(c => c.id === categoryId);
        if (index === -1) return;
        moveCategory(index, index + offset);
      },

      // --- Product CRUD ---
      addProduct: (categoryId, name, price) => {
        const id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: [...(state.products[categoryId] || []), { id, name: name.toUpperCase(), price }],
          },
          isSeedMenu: false,
        }));
      },

      removeProduct: (categoryId, productId) => {
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: (state.products[categoryId] || []).filter(p => p.id !== productId),
          },
          isSeedMenu: false,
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
          isSeedMenu: false,
        }));
      },

      // --- Product Reordering & Category Moving ---
      reorderProducts: (categoryId, newProducts) => {
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: newProducts,
          },
          isSeedMenu: false,
        }));
      },

      moveProduct: (categoryId, fromIndex, toIndex) => {
        const { products } = get();
        const list = products[categoryId] || [];
        if (toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) return;
        const updated = [...list];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: updated,
          },
          isSeedMenu: false,
        }));
      },

      moveProductByOffset: (categoryId, productId, offset) => {
        const { products, moveProduct } = get();
        const list = products[categoryId] || [];
        const index = list.findIndex(p => p.id === productId);
        if (index === -1) return;
        moveProduct(categoryId, index, index + offset);
      },

      moveProductToCategory: (fromCategoryId, toCategoryId, productId, updates = {}) => {
        const { products, updateProduct } = get();
        if (fromCategoryId === toCategoryId) {
          if (Object.keys(updates).length > 0) {
            updateProduct(fromCategoryId, productId, updates);
          }
          return;
        }
        const fromList = products[fromCategoryId] || [];
        const prod = fromList.find(p => p.id === productId);
        if (!prod) return;
        const updatedProd = { ...prod, ...updates };

        set(state => ({
          products: {
            ...state.products,
            [fromCategoryId]: (state.products[fromCategoryId] || []).filter(p => p.id !== productId),
            [toCategoryId]: [...(state.products[toCategoryId] || []), updatedProd],
          },
          isSeedMenu: false,
        }));
      },

      // Reset to defaults (explicit user action only)
      resetMenu: () => {
        set({ categories: defaultCategories, products: defaultProducts, isSeedMenu: false });
      },
    }),
    {
      name: MENU_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        categories: state.categories,
        products: state.products,
      }),
    }
  )
);

export default useMenuStore;
