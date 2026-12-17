import { Plus, Minus, Trash2 } from 'lucide-react';
import { formatTL } from '../../utils/formatCurrency';

export default function CartItem({ item, onIncrement, onDecrement, onRemove }) {
  const lineTotal = item.price * item.qty;

  return (
    <div className="px-3 py-2.5 border-b border-border hover:bg-gray-50/80 transition group bg-white">
      {/* 1. Satır: Ürün Adı (Eksiksiz Tam Gösterim) ve Satır Toplamı */}
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="text-[13px] font-bold text-text-primary leading-snug whitespace-normal break-words flex-1 min-w-0 pr-1">
          {item.name}
        </div>
        <div className="text-[14px] font-black tabular-nums text-text-primary shrink-0 text-right">
          {formatTL(lineTotal)}
        </div>
      </div>

      {/* 2. Satır: Birim Fiyat / Detay + Adet Kontrolleri (Stepper) + Silme Butonu */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="text-[11px] text-text-muted font-medium">
          {formatTL(item.price)} <span className="opacity-75">/ adet</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Adet Artır / Azalt (Stepper) */}
          <div className="flex items-center bg-gray-100 rounded-lg p-0.5 border border-border/40">
            <button
              type="button"
              onClick={() => onDecrement(item.id)}
              className="w-7 h-7 flex items-center justify-center rounded-md bg-white hover:bg-gray-200 active:scale-90 text-text-secondary transition shadow-2xs cursor-pointer"
              title="Adedi Azalt"
              aria-label="Adedi Azalt"
            >
              <Minus size={13} strokeWidth={2.5} />
            </button>
            <span className="w-8 text-center text-[12px] font-black tabular-nums text-text-primary select-none">
              {item.qty}
            </span>
            <button
              type="button"
              onClick={() => onIncrement(item.id)}
              className="w-7 h-7 flex items-center justify-center rounded-md bg-white hover:bg-gray-200 active:scale-90 text-text-secondary transition shadow-2xs cursor-pointer"
              title="Adedi Artır"
              aria-label="Adedi Artır"
            >
              <Plus size={13} strokeWidth={2.5} />
            </button>
          </div>

          {/* Silme Butonu */}
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="w-7 h-7 flex items-center justify-center rounded-md bg-rose-50 hover:bg-rose-100 active:scale-90 text-pos-red transition cursor-pointer"
            title="Ürünü Adisyondan Çıkar"
            aria-label="Ürünü Adisyondan Çıkar"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
