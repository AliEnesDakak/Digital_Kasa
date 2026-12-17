import { Calculator, Banknote, CreditCard, Receipt } from 'lucide-react';
import useSessionStore from '../stores/sessionStore';
import { formatTLFull } from '../utils/formatCurrency';
import { useDragScroll } from '../hooks/useDragScroll';

export default function Register() {
  const pageScrollRef = useDragScroll({ direction: 'vertical' });
  const { dailyTotals, dailyOrderCount } = useSessionStore();
  const totalSales = dailyTotals.cash + dailyTotals.creditCard + dailyTotals.accountTransfer + dailyTotals.other;

  const items = [
    { label: 'Nakit', amount: dailyTotals.cash, icon: Banknote, color: 'text-pos-green' },
    { label: 'Kredi Kartı', amount: dailyTotals.creditCard, icon: CreditCard, color: 'text-pos-blue' },
    { label: 'Cariye Aktarılan', amount: dailyTotals.accountTransfer, icon: Receipt, color: 'text-pos-orange' },
    { label: 'Diğer', amount: dailyTotals.other, icon: Calculator, color: 'text-gray-400' },
  ];

  return (
    <div
      ref={pageScrollRef}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
      }}
      className="h-full overflow-y-auto scroll-smooth"
    >
      <div className="max-w-[600px] mx-auto p-5">
        <h2 className="text-[18px] font-extrabold text-text-primary mb-1">Kasa</h2>
        <p className="text-[13px] text-text-muted mb-5">Günlük kasa durumu</p>

        {/* Total */}
        <div className="bg-charcoal text-white rounded-xl p-5 mb-4">
          <div className="text-[11px] font-bold uppercase text-gray-400">Kasa Toplamı</div>
          <div className="text-[32px] font-extrabold tabular-nums mt-1">{formatTLFull(totalSales)}</div>
          <div className="text-[12px] text-gray-400 mt-1">{dailyOrderCount} adisyon</div>
        </div>

        {/* Breakdown */}
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="flex items-center gap-3 px-4 py-3.5 border-b border-border last:border-0">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center bg-surface-muted ${item.color}`}>
                  <Icon size={18} />
                </div>
                <div className="flex-1">
                  <span className="text-[13px] font-semibold text-text-primary">{item.label}</span>
                </div>
                <span className="text-[15px] font-extrabold tabular-nums">{formatTLFull(item.amount)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
