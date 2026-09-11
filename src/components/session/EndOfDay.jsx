import { AlertTriangle } from 'lucide-react';

export default function EndOfDay({ orderCount, onClose }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4 mt-4">
      <h3 className="text-[14px] font-bold text-text-primary mb-3">Gün sonu</h3>

      <p className="text-[13px] text-text-secondary mb-3">
        Toplam: <span className="font-bold">{orderCount} adisyon</span>
      </p>

      {/* Warning list */}
      <div className="space-y-2 mb-4">
        <div className="flex items-start gap-2 text-[12px] text-text-secondary">
          <AlertTriangle size={14} className="text-pos-orange shrink-0 mt-0.5" />
          <span>Gün sonu işlemi tüm açık kasaları kesinleştirir.</span>
        </div>
        <div className="flex items-start gap-2 text-[12px] text-text-secondary">
          <AlertTriangle size={14} className="text-pos-orange shrink-0 mt-0.5" />
          <span>Açık adisyonlar otomatik olarak kapatılır.</span>
        </div>
        <div className="flex items-start gap-2 text-[12px] text-text-secondary">
          <AlertTriangle size={14} className="text-pos-orange shrink-0 mt-0.5" />
          <span>Bu işlem geri alınamaz. Günlük raporlar kesinleşir.</span>
        </div>
      </div>

      <button
        id="btn-end-of-day"
        onClick={onClose}
        className="w-full h-11 bg-pos-red text-white text-[14px] font-bold rounded-lg hover:brightness-110 transition"
      >
        Gün sonu
      </button>
    </div>
  );
}
