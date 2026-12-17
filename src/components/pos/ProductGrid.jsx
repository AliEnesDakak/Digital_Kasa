import { useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import useMenuStore from '../../stores/menuStore';
import useStockStore from '../../stores/stockStore';
import { formatTL } from '../../utils/formatCurrency';
import { useDragScroll } from '../../hooks/useDragScroll';

export default function ProductGrid({ activeCategory, onAddProduct }) {
  const categories = useMenuStore((s) => s.categories);
  const products = useMenuStore((s) => s.products);
  const stock = useStockStore((s) => s.stock);
  const getStockForProduct = useStockStore((s) => s.getStockForProduct);

  const [search, setSearch] = useState('');
  const scrollRef = useDragScroll({ direction: 'vertical' });

  // If search is active, search across all products; otherwise show active category
  const displayedProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return (products[activeCategory] || []).map((p) => ({
        ...p,
        categoryName: categories.find((c) => c.id === activeCategory)?.name || '',
      }));
    }

    // Search across all categories
    const results = [];
    categories.forEach((cat) => {
      const catProds = products[cat.id] || [];
      catProds.forEach((p) => {
        if (p.name.toLowerCase().includes(q)) {
          results.push({ ...p, categoryName: cat.name });
        }
      });
    });
    return results;
  }, [search, activeCategory, products, categories]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Search Bar & Header */}
      <div className="px-3 py-2 bg-white border-b border-border flex items-center gap-2 shrink-0">
        <div className="flex-1 flex items-center gap-2 px-3 h-8 bg-gray-50/90 border border-border/80 rounded-lg focus-within:border-charcoal focus-within:bg-white transition">
          <Search size={14} className="text-text-muted shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ürün ara (tüm menü)..."
            className="flex-1 text-[12px] bg-transparent outline-none placeholder:text-text-muted"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="p-0.5 hover:bg-gray-200 rounded-full text-text-muted transition cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
        <span className="text-[11px] font-bold text-text-muted shrink-0 tabular-nums">
          {displayedProducts.length} ürün
        </span>
      </div>

      {/* Product Cards Grid with Drag-to-Scroll */}
      <div
        ref={scrollRef}
        style={{
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y',
        }}
        className="flex-1 overflow-y-auto p-3 scroll-smooth"
      >
        {displayedProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12 text-text-muted">
            <span className="text-[13px] font-medium">
              {search ? 'Aramanıza uygun ürün bulunamadı.' : 'Bu kategoride henüz ürün bulunmuyor.'}
            </span>
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-2 text-[12px] font-bold text-charcoal underline cursor-pointer"
              >
                Aramayı Temizle
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(140px,100%),1fr))] gap-2.5">
            {displayedProducts.map((product) => {
              const s = getStockForProduct ? getStockForProduct(product) : stock[product.id];
              const isTracked = s && s.trackStock;
              const isOut = isTracked && s.quantity <= 0;
              const isLow = isTracked && s.quantity > 0 && s.quantity <= s.lowStockThreshold;

              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => !isOut && onAddProduct(product)}
                  disabled={isOut}
                  className={`relative flex flex-col items-center justify-center p-3 min-h-[90px] w-full min-w-0 bg-white border rounded-xl transition-all text-center select-none cursor-pointer ${
                    isOut
                      ? 'border-pos-red/40 bg-pos-red-light/20 opacity-60 cursor-not-allowed'
                      : isLow
                        ? 'border-pos-orange/40 hover:border-pos-orange hover:shadow-md active:scale-[0.98] active:bg-gray-50'
                        : 'border-border hover:border-charcoal/40 hover:shadow-md active:scale-[0.98] active:bg-gray-50'
                  }`}
                >
                  {/* Category tag if in global search mode */}
                  {search && product.categoryName && (
                    <span className="max-w-full whitespace-normal break-words text-[9px] font-bold text-text-muted bg-gray-100 px-1.5 py-0.2 rounded-full mb-1">
                      {product.categoryName}
                    </span>
                  )}

                  <span className="w-full min-w-0 text-[13px] font-bold text-text-primary leading-snug whitespace-normal break-words px-1">
                    {product.name}
                  </span>
                  <span className="text-[14px] font-black text-pos-green tabular-nums mt-1.5">
                    {formatTL(product.price)}
                  </span>

                  {/* Stock Indicator */}
                  {isTracked && (
                    <span
                      className={`text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded-full ${
                        isOut
                          ? 'bg-pos-red-light text-pos-red'
                          : isLow
                            ? 'bg-pos-orange-light text-pos-orange'
                            : 'text-text-muted bg-gray-100'
                      }`}
                    >
                      {isOut ? 'TÜKENDİ' : `Stok: ${s.quantity} ${s.unit || ''}`.trim()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
