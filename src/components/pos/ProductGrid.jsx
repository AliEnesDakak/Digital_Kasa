import useMenuStore from '../../stores/menuStore';
import useStockStore from '../../stores/stockStore';
import { formatTL } from '../../utils/formatCurrency';

export default function ProductGrid({ activeCategory, onAddProduct }) {
  const products = useMenuStore(s => s.products);
  const stock = useStockStore(s => s.stock);
  const categoryProducts = products[activeCategory] || [];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-border bg-white shrink-0">
        <span className="text-[11px] font-bold text-text-muted uppercase tracking-wide">Ürünler</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        <div className="grid grid-cols-3 gap-1.5">
          {categoryProducts.map(product => {
            const s = stock[product.id];
            const isTracked = s && s.trackStock;
            const isOut = isTracked && s.quantity <= 0;
            const isLow = isTracked && s.quantity > 0 && s.quantity <= s.lowStockThreshold;

            return (
              <button
                key={product.id}
                onClick={() => !isOut && onAddProduct(product)}
                disabled={isOut}
                className={`relative flex flex-col items-center justify-center gap-1 p-3 min-h-[80px] bg-white border rounded-lg transition-all text-center ${
                  isOut
                    ? 'border-pos-red/40 opacity-50 cursor-not-allowed'
                    : isLow
                      ? 'border-pos-orange/40 hover:border-pos-orange hover:shadow-sm active:bg-gray-50'
                      : 'border-border hover:border-charcoal-lighter hover:shadow-sm active:bg-gray-50'
                }`}
              >
                <span className="text-[12px] font-bold text-text-primary leading-tight">
                  {product.name}
                </span>
                <span className="text-[13px] font-extrabold text-pos-green tabular-nums">
                  {formatTL(product.price)}
                </span>
                {/* Stock indicator */}
                {isTracked && (
                  <span className={`text-[9px] font-bold mt-0.5 ${
                    isOut ? 'text-pos-red' : isLow ? 'text-pos-orange' : 'text-text-muted'
                  }`}>
                    {isOut ? 'TÜKENDİ' : `Stok: ${s.quantity}`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
