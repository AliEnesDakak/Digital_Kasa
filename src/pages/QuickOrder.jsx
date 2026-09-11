import { useState } from 'react';
import { ShoppingCart, Settings2 } from 'lucide-react';
import useOrderStore from '../stores/orderStore';
import useMenuStore from '../stores/menuStore';
import ReceiptPanel from '../components/pos/ReceiptPanel';
import CategoryList from '../components/pos/CategoryList';
import ProductGrid from '../components/pos/ProductGrid';
import MenuEditor from '../components/pos/MenuEditor';

export default function QuickOrder() {
  const categories = useMenuStore(s => s.categories);
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id || '');
  const addItem = useOrderStore(s => s.addItem);
  const [activeTab, setActiveTab] = useState('pos'); // 'pos' | 'edit'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Tab bar */}
      <div className="flex items-center bg-white border-b border-border shrink-0">
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex items-center gap-1.5 px-4 h-10 text-[12px] font-bold transition-colors relative ${
            activeTab === 'pos' ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          <ShoppingCart size={14} />
          Sipariş
          {activeTab === 'pos' && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-charcoal rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('edit')}
          className={`flex items-center gap-1.5 px-4 h-10 text-[12px] font-bold transition-colors relative ${
            activeTab === 'edit' ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          <Settings2 size={14} />
          Menü Düzenle
          {activeTab === 'edit' && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-charcoal rounded-full" />
          )}
        </button>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'pos' ? (
          <div className="flex h-full overflow-hidden">
            {/* Left: Receipt panel */}
            <div className="w-[280px] shrink-0 h-full overflow-hidden">
              <ReceiptPanel />
            </div>

            {/* Middle: Category list */}
            <div className="w-[180px] shrink-0 h-full overflow-hidden">
              <CategoryList
                activeCategory={activeCategory}
                onSelectCategory={setActiveCategory}
              />
            </div>

            {/* Right: Product grid */}
            <div className="flex-1 min-w-0 h-full overflow-hidden bg-surface-muted">
              <ProductGrid
                activeCategory={activeCategory}
                onAddProduct={addItem}
              />
            </div>
          </div>
        ) : (
          <MenuEditor />
        )}
      </div>
    </div>
  );
}
