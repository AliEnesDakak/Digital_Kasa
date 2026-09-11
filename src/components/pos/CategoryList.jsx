import useMenuStore from '../../stores/menuStore';

export default function CategoryList({ activeCategory, onSelectCategory }) {
  const categories = useMenuStore(s => s.categories);

  return (
    <div className="flex flex-col h-full bg-surface-muted border-r border-border overflow-hidden">
      <div className="px-3 py-2 border-b border-border bg-white shrink-0">
        <span className="text-[11px] font-bold text-text-muted uppercase tracking-wide">Kategoriler</span>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <div className="flex flex-col gap-1 p-1.5">
          {categories.map(cat => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`flex items-center gap-2 px-3 py-3 rounded-lg text-left transition-colors ${
                  isActive
                    ? 'bg-white border border-border shadow-sm'
                    : 'hover:bg-white/60 border border-transparent'
                }`}
              >
                <span className="text-[16px] leading-none">{cat.icon}</span>
                <span
                  className={`text-[12px] font-bold leading-tight ${
                    isActive ? 'text-text-primary' : 'text-text-secondary'
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
