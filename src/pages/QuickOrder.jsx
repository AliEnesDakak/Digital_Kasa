import { useState } from 'react';
import { ShoppingCart, Settings2 } from 'lucide-react';
import useOrderStore from '../stores/orderStore';
import useMenuStore from '../stores/menuStore';
import ReceiptPanel from '../components/pos/ReceiptPanel';
import CategoryList from '../components/pos/CategoryList';
import ProductGrid from '../components/pos/ProductGrid';
import MenuEditor from '../components/pos/MenuEditor';

export default function QuickOrder() {
  const categories = useMenuStore((s) => s.categories);
  const [selectedCategory, setSelectedCategory] = useState(categories[0]?.id || '');
  const activeCategory = categories.some((c) => c.id === selectedCategory)
    ? selectedCategory
    : (categories[0]?.id || '');
  const setActiveCategory = setSelectedCategory;
  const addItem = useOrderStore((s) => s.addItem);
  const [activeTab, setActiveTab] = useState('pos'); // 'pos' | 'edit'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Üst Bar: Sipariş / Menü Düzenle sekmeleri */}
      <div className="flex items-center bg-white border-b border-border shrink-0 h-11">
        <div className="w-full md:w-[280px] lg:w-[320px] xl:w-[350px] shrink-0 h-full flex items-center px-2.5 md:border-r border-border gap-1.5 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('pos')}
            className={`flex-1 flex items-center justify-center gap-1.5 h-8 text-[12px] font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'pos'
                ? 'bg-charcoal text-white shadow-xs'
                : 'text-text-muted hover:text-text-secondary hover:bg-gray-100'
            }`}
          >
            <ShoppingCart size={14} />
            Sipariş
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`flex-1 flex items-center justify-center gap-1.5 h-8 text-[12px] font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'edit'
                ? 'bg-charcoal text-white shadow-xs'
                : 'text-text-muted hover:text-text-secondary hover:bg-gray-100'
            }`}
          >
            <Settings2 size={14} />
            Menü Düzenle
          </button>
        </div>
      </div>

      {/* Ana İçerik Alanı */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'pos' ? (
          <div className="flex flex-col md:flex-row h-full overflow-hidden">
            {/* Sol Sütun: Adisyon Paneli */}
            <div className="w-full md:w-[280px] lg:w-[320px] xl:w-[350px] shrink-0 h-[42%] md:h-full overflow-hidden border-b md:border-b-0 border-border">
              <ReceiptPanel />
            </div>

            {/* Sağ Alan: Dikey Kategori Listesi + Ürün Kartları Gridi */}
            <div className="flex-1 min-w-0 min-h-0 flex h-full overflow-hidden">
              {/* Orta Sütun: Dikey Kategori Listesi */}
              <div className="w-[115px] sm:w-[130px] lg:w-[140px] shrink-0 h-full overflow-hidden border-r border-border bg-white p-1.5">
                <CategoryList
                  activeCategory={activeCategory}
                  onSelectCategory={setActiveCategory}
                />
              </div>

              {/* Sağ Sütun: Ürün Kartları Gridi */}
              <div className="flex-1 min-w-0 h-full overflow-hidden bg-surface-muted">
                <ProductGrid
                  activeCategory={activeCategory}
                  onAddProduct={addItem}
                />
              </div>
            </div>
          </div>
        ) : (
          <MenuEditor />
        )}
      </div>
    </div>
  );
}
