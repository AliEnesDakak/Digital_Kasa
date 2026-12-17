import { ChevronUp, ChevronDown } from 'lucide-react';
import useMenuStore from '../../stores/menuStore';
import { useDragScroll } from '../../hooks/useDragScroll';

export default function CategoryList({ activeCategory, onSelectCategory }) {
  const categories = useMenuStore((s) => s.categories);
  const scrollRef = useDragScroll({ direction: 'vertical' });

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'up' ? -180 : 180;
      scrollRef.current.scrollBy({ top: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-col h-full select-none overflow-hidden w-full">
      {/* Yukarı Ok */}
      <button
        type="button"
        onClick={() => scroll('up')}
        className="w-full h-7 shrink-0 flex items-center justify-center rounded-lg bg-gray-50 hover:bg-gray-200 active:scale-95 text-text-secondary border border-border transition shadow-2xs cursor-pointer"
        title="Yukarı Kaydır"
        aria-label="Yukarı Kaydır"
      >
        <ChevronUp size={16} />
      </button>

      {/* Dikey Kategori Listesi */}
      <div
        ref={scrollRef}
        style={{
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
        className="flex-1 flex flex-col gap-1 overflow-y-auto scrollbar-hide py-1 px-0.5 scroll-smooth cursor-grab"
      >
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`flex items-center gap-1.5 px-2 py-1.5 w-full min-w-0 rounded-lg text-left shrink-0 transition-all cursor-pointer border ${
                isActive
                  ? 'bg-charcoal text-white border-charcoal shadow-xs scale-[1.02]'
                  : 'bg-gray-50/80 hover:bg-gray-100 text-text-secondary border-border/80 hover:border-gray-300'
              }`}
            >
              <span className="text-[14px] leading-none shrink-0">{cat.icon}</span>
              <span
                className={`flex-1 min-w-0 text-[11px] tracking-tight leading-tight whitespace-normal break-words ${
                  isActive ? 'font-black text-white' : 'font-bold text-text-secondary'
                }`}
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Aşağı Ok */}
      <button
        type="button"
        onClick={() => scroll('down')}
        className="w-full h-7 shrink-0 flex items-center justify-center rounded-lg bg-gray-50 hover:bg-gray-200 active:scale-95 text-text-secondary border border-border transition shadow-2xs cursor-pointer"
        title="Aşağı Kaydır"
        aria-label="Aşağı Kaydır"
      >
        <ChevronDown size={16} />
      </button>
    </div>
  );
}
