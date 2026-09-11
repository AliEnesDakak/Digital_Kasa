import { Plus, Minus, Trash2 } from 'lucide-react';
import { formatTL } from '../../utils/formatCurrency';

export default function CartItem({ item, onIncrement, onDecrement, onRemove }) {
  const lineTotal = item.price * item.qty;

  return (
    <div className="flex items-center gap-2 px-3 py-2 border-b border-border hover:bg-gray-50 group">
      {/* Item info */}
      <div className="flex-1 min-w-0">
        <div className="text-[12px] font-semibold text-text-primary truncate leading-tight">
          {item.name}
        </div>
        <div className="text-[11px] text-text-muted mt-0.5">
          {formatTL(item.price)} × {item.qty}
        </div>
      </div>

      {/* Qty controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={() => onDecrement(item.id)}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-secondary transition cursor-pointer"
          title="Azalt"
        >
          <Minus size={14} />
        </button>
        <span className="w-8 text-center text-[13px] font-bold tabular-nums">
          {item.qty}
        </span>
        <button
          onClick={() => onIncrement(item.id)}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-secondary transition cursor-pointer"
          title="Artır"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Line total */}
      <div className="w-[65px] text-right text-[13px] font-black tabular-nums text-text-primary shrink-0">
        {formatTL(lineTotal)}
      </div>

      {/* Delete - permanently visible for touch */}
      <button
        onClick={() => onRemove(item.id)}
        className="w-8 h-8 flex items-center justify-center rounded-lg bg-pos-red-light/60 hover:bg-pos-red text-pos-red hover:text-white active:scale-90 transition cursor-pointer shrink-0"
        title="Sepetten Çıkar"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
