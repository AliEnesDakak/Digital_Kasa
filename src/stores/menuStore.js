import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { categories as defaultCategories, products as defaultProducts } from '../data/menu.js';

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

      // --- Category Reordering ---
      reorderCategories: (newCategories) => {
        set({ categories: newCategories });
      },

      moveCategory: (fromIndex, toIndex) => {
        const { categories } = get();
        if (toIndex < 0 || toIndex >= categories.length || fromIndex === toIndex) return;
        const updated = [...categories];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        set({ categories: updated });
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

      // --- Product Reordering & Category Moving ---
      reorderProducts: (categoryId, newProducts) => {
        set(state => ({
          products: {
            ...state.products,
            [categoryId]: newProducts,
          },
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
        }));
      },

      // Reset to defaults
      resetMenu: () => {
        set({ categories: defaultCategories, products: defaultProducts });
      },
    }),
    {
      name: 'ally-cafe-menu-v4',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export default useMenuStore;
